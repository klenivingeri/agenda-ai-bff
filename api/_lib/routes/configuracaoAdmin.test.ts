import { describe, expect, it } from 'vitest'
import type { ConfiguracaoAdminDto, ConfiguracaoPedidoDto } from '../../../shared/contracts.ts'
import { FUNCIONAMENTO_PADRAO } from '../../../shared/funcionamento.ts'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste' }

interface Cenario {
  aplicacao: AplicacaoFetch
  repositorios: FakeRepositorios
  cookie: Record<string, string>
}

function enviar(metodo: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  return new Request('http://localhost/api/painel/configuracao', { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const login = new Request('http://localhost/api/auth/google', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-tenant-id': tenant },
    body: JSON.stringify({ credencial: 'dono@casa.com' }),
  })
  const sessao = ((await aplicacao(login)).headers.get('set-cookie') ?? '').split(';')[0] ?? ''
  return { aplicacao, repositorios, cookie: { cookie: sessao } }
}

async function ler(cenario: Cenario): Promise<ConfiguracaoAdminDto> {
  return (await (await cenario.aplicacao(enviar('GET', undefined, cenario.cookie))).json()) as ConfiguracaoAdminDto
}

function pedidoDe(atual: ConfiguracaoAdminDto, mudancas: Partial<ConfiguracaoPedidoDto> = {}): ConfiguracaoPedidoDto {
  const pedido: Partial<ConfiguracaoAdminDto> = { ...atual, ...mudancas }
  delete pedido.fusoHorario
  return pedido as ConfiguracaoPedidoDto
}

describe('configuração do painel: acesso', () => {
  it('sem sessão dá 401 e barbeiro dá 403, sem alterar nada', async () => {
    const cenario = await montar()
    expect((await cenario.aplicacao(enviar('GET'))).status).toBe(401)
    const atual = await ler(cenario)
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    const resposta = await cenario.aplicacao(enviar('PUT', pedidoDe(atual, { whatsappBarbearia: '5511999998888' }), cenario.cookie))
    expect(resposta.status).toBe(403)
    expect(cenario.repositorios.configuracoes.itens[0]!.whatsappBarbearia).toBe('')
  })
})

describe('configuração do painel: edição', () => {
  it('lê a configuração padrão sem _id nem tenant', async () => {
    const atual = await ler(await montar())
    expect(atual).toMatchObject({ grade: 15, ultrapassaGrade: false, modoConfirmacao: 'AUTO', fusoHorario: 'America/Sao_Paulo' })
    expect(atual).not.toHaveProperty('tenant')
    expect(atual).not.toHaveProperty('_id')
  })

  it('lê o funcionamento padrão, e salvar grava o novo horário', async () => {
    const cenario = await montar()
    const atual = await ler(cenario)
    expect(atual.funcionamento).toEqual(FUNCIONAMENTO_PADRAO)
    const sabadoFechado = atual.funcionamento.map((dia) => (dia.diaSemana === 6 ? { ...dia, expediente: null } : dia))
    await cenario.aplicacao(enviar('PUT', pedidoDe(atual, { funcionamento: sabadoFechado }), cenario.cookie))
    expect((await ler(cenario)).funcionamento[6]).toEqual({ diaSemana: 6, expediente: null })
  })

  it('grava os campos, devolve o aviso em ISO e preserva o fuso horário', async () => {
    const cenario = await montar()
    const atual = await ler(cenario)
    const aviso = { ativo: true, mensagem: 'Fechado no feriado', tipo: 'ALERTA' as const, inicio: '2026-12-24T09:00:00.000Z', fim: '2026-12-26T09:00:00.000Z' }
    const pedido = pedidoDe(atual, { aviso, grade: 30, ultrapassaGrade: true, whatsappBarbearia: '5511999998888', modoAgenda: 'SEQUENTIAL', janelaSequencia: 4 })
    const resposta = await cenario.aplicacao(enviar('PUT', pedido, cenario.cookie))
    expect(resposta.status).toBe(200)
    expect(await ler(cenario)).toEqual({ ...pedido, fusoHorario: 'America/Sao_Paulo' })
    expect(cenario.repositorios.configuracoes.itens[0]!.aviso.inicio).toBeInstanceOf(Date)
  })
})

describe('configuração do painel: validação', () => {
  const invalidos: [string, (atual: ConfiguracaoAdminDto) => unknown][] = [
    ['grade fora da lista', (a) => pedidoDe(a, { grade: 20 as 15 })],
    ['grade de 45 min removida', (a) => pedidoDe(a, { grade: 45 as 15 })],
    ['cor sem #', (a) => pedidoDe(a, { aparencia: { subtitulo: 'x', corPrincipal: 'F97316' } })],
    ['WhatsApp com máscara', (a) => pedidoDe(a, { whatsappBarbearia: '(11) 99999-8888' })],
    ['aviso ativo sem mensagem', (a) => pedidoDe(a, { aviso: { ...a.aviso, ativo: true, mensagem: '' } })],
    ['aviso terminando antes de começar', (a) => pedidoDe(a, { aviso: { ...a.aviso, inicio: '2026-12-26T09:00:00.000Z', fim: '2026-12-24T09:00:00.000Z' } })],
    ['data de aviso inválida', (a) => pedidoDe(a, { aviso: { ...a.aviso, inicio: 'ontem' } })],
    ['janela do Sequência zerada', (a) => pedidoDe(a, { janelaSequencia: 0 })],
    ['funcionamento com 6 dias', (a) => pedidoDe(a, { funcionamento: a.funcionamento.slice(1) })],
    ['funcionamento fechando antes de abrir', (a) => pedidoDe(a, { funcionamento: a.funcionamento.map((d) => (d.diaSemana === 1 ? { ...d, expediente: { inicio: '18:00', fim: '09:00' } } : d)) })],
    ['intervalo fracionado', (a) => pedidoDe(a, { intervaloAtendimentoMin: 7.5 })],
  ]

  it.each(invalidos)('recusa com 400 e não grava: %s', async (_nome, montarPedido) => {
    const cenario = await montar()
    const antes = structuredClone(cenario.repositorios.configuracoes.itens[0])
    const resposta = await cenario.aplicacao(enviar('PUT', montarPedido(await ler(cenario)), cenario.cookie))
    expect(resposta.status).toBe(400)
    expect(cenario.repositorios.configuracoes.itens[0]).toEqual(antes)
  })
})
