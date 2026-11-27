import { describe, expect, it } from 'vitest'
import type { MembroAdminDto, NovoMembroPedidoDto } from '../../../shared/contracts.ts'
import { FUNCIONAMENTO_PADRAO } from '../../../shared/funcionamento.ts'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { mongodbUri: 'x', mongodbDb: 'y', sessionSecret: 'z'.repeat(32) }
const SENHA = 'senha-longa-1'

interface Cenario {
  aplicacao: AplicacaoFetch
  repositorios: FakeRepositorios
  tenant: string
  cookie: Record<string, string>
}

function enviar(metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  return new Request(`http://localhost/api${caminho}`, { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function entrar(aplicacao: AplicacaoFetch, tenant: string, email: string, senha: string): Promise<string> {
  const resposta = await aplicacao(enviar('POST', '/auth/login', { email, senha }, { 'x-tenant-id': tenant }))
  return (resposta.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
}

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com', senha: SENHA })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  return { aplicacao, repositorios, tenant, cookie: { cookie: await entrar(aplicacao, tenant, 'dono@casa.com', SENHA) } }
}

const dias = [1, 2, 3].map((diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: { inicio: '12:00', fim: '13:00' } }))

const novoBarbeiro = (extra: Partial<NovoMembroPedidoDto> = {}): NovoMembroPedidoDto => ({
  nome: 'João',
  email: 'Joao@Casa.com ',
  senha: 'outra-senha-1',
  papel: 'BARBER',
  ativo: true,
  atende: true,
  horarios: dias,
  folgas: [{ data: '2026-12-25', motivo: 'Natal' }],
  permissoes: { recebeAvisos: false, confirmaContato: false },
  ...extra,
})

/** Corpo do PUT: os mesmos dados, sem e-mail e senha (o e-mail não muda e a senha tem rota própria). */
function pedidoDeEdicao(extra: Record<string, unknown> = {}): Record<string, unknown> {
  const pedido: Record<string, unknown> = { ...novoBarbeiro(), ...extra }
  delete pedido.email
  delete pedido.senha
  return pedido
}

async function incluir(cenario: Cenario, pedido: NovoMembroPedidoDto): Promise<Response> {
  return cenario.aplicacao(enviar('POST', '/painel/equipe', pedido, cenario.cookie))
}

describe('equipe do painel: acesso', () => {
  it('sem sessão dá 401 e barbeiro dá 403', async () => {
    const cenario = await montar()
    expect((await cenario.aplicacao(enviar('GET', '/painel/equipe'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    expect((await incluir(cenario, novoBarbeiro())).status).toBe(403)
    expect(cenario.repositorios.equipe.itens).toHaveLength(1)
  })
})

describe('equipe do painel: criar', () => {
  it('cria com e-mail normalizado, sem devolver senha, e o novo membro consegue entrar', async () => {
    const cenario = await montar()
    const resposta = await incluir(cenario, novoBarbeiro())
    expect(resposta.status).toBe(201)
    const criado = (await resposta.json()) as MembroAdminDto
    expect(criado).toMatchObject({ nome: 'João', email: 'joao@casa.com', papel: 'BARBER' })
    expect(JSON.stringify(criado)).not.toContain('senha')
    expect(await entrar(cenario.aplicacao, cenario.tenant, 'joao@casa.com', 'outra-senha-1')).toContain('bh_sessao=')
  })

  it('recusa e-mail repetido (409), e-mail inválido e senha curta (400)', async () => {
    const cenario = await montar()
    await incluir(cenario, novoBarbeiro())
    expect((await incluir(cenario, novoBarbeiro({ email: 'JOAO@casa.com' }))).status).toBe(409)
    expect((await incluir(cenario, novoBarbeiro({ email: 'sem-arroba' }))).status).toBe(400)
    expect((await incluir(cenario, novoBarbeiro({ email: 'a@casa.com', senha: 'curta' }))).status).toBe(400)
    expect(cenario.repositorios.equipe.itens).toHaveLength(2)
  })
})

describe('equipe do painel: horários e folgas', () => {
  const invalidos: [string, Partial<NovoMembroPedidoDto>][] = [
    ['dia repetido', { horarios: [dias[0]!, dias[0]!] }],
    ['expediente invertido', { horarios: [{ diaSemana: 1, expediente: { inicio: '18:00', fim: '09:00' }, almoco: null }] }],
    ['almoço fora do expediente', { horarios: [{ diaSemana: 1, expediente: { inicio: '09:00', fim: '12:00' }, almoco: { inicio: '12:00', fim: '13:00' } }] }],
    ['almoço em dia de folga fixa', { horarios: [{ diaSemana: 0, expediente: null, almoco: { inicio: '12:00', fim: '13:00' } }] }],
    ['hora mal formada', { horarios: [{ diaSemana: 1, expediente: { inicio: '9h', fim: '18:00' }, almoco: null }] }],
    ['trabalhar no domingo, com a barbearia fechada', { horarios: [{ diaSemana: 0, expediente: { inicio: '09:00', fim: '12:00' }, almoco: null }] }],
    ['entrar antes de a barbearia abrir', { horarios: [{ diaSemana: 1, expediente: { inicio: '08:00', fim: '12:00' }, almoco: null }] }],
    ['sair depois de a barbearia fechar', { horarios: [{ diaSemana: 1, expediente: { inicio: '09:00', fim: '20:00' }, almoco: null }] }],
    ['folga em data inexistente', { folgas: [{ data: '2026-02-30', motivo: '' }] }],
    ['folga repetida', { folgas: [{ data: '2026-12-25', motivo: '' }, { data: '2026-12-25', motivo: 'x' }] }],
  ]

  it.each(invalidos)('recusa com 400: %s', async (_nome, extra) => {
    const cenario = await montar()
    expect((await incluir(cenario, novoBarbeiro(extra))).status).toBe(400)
    expect(cenario.repositorios.equipe.itens).toHaveLength(1)
  })

  it('segue o funcionamento configurado: com a segunda mais curta, o expediente padrão não cabe mais', async () => {
    const cenario = await montar()
    const configuracao = cenario.repositorios.configuracoes.itens[0]!
    configuracao.funcionamento = FUNCIONAMENTO_PADRAO.map((dia) => (dia.diaSemana === 1 ? { ...dia, expediente: { inicio: '12:00', fim: '14:00' } } : dia))
    const resposta = await incluir(cenario, novoBarbeiro())
    expect(resposta.status).toBe(400)
    expect(await resposta.text()).toContain('12:00-14:00')
  })

  it('ordena horários por dia e folgas por data', async () => {
    const cenario = await montar()
    const folgas = [{ data: '2026-12-31', motivo: '' }, { data: '2026-12-25', motivo: '' }]
    const criado = (await (await incluir(cenario, novoBarbeiro({ horarios: [...dias].reverse(), folgas }))).json()) as MembroAdminDto
    expect(criado.horarios.map((h) => h.diaSemana)).toEqual([1, 2, 3])
    expect(criado.folgas.map((f) => f.data)).toEqual(['2026-12-25', '2026-12-31'])
  })
})

describe('equipe do painel: editar', () => {
  it('edita papel e permissões de outro membro e preserva e-mail e senha', async () => {
    const cenario = await montar()
    const criado = (await (await incluir(cenario, novoBarbeiro())).json()) as MembroAdminDto
    const pedido = pedidoDeEdicao({ papel: 'MANAGER', permissoes: { recebeAvisos: true, confirmaContato: true } })
    const resposta = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${criado.id}`, pedido, cenario.cookie))
    expect(await resposta.json()).toMatchObject({ papel: 'MANAGER', email: 'joao@casa.com', permissoes: { confirmaContato: true } })
    expect(await entrar(cenario.aplicacao, cenario.tenant, 'joao@casa.com', 'outra-senha-1')).toContain('bh_sessao=')
  })

  it('o admin não muda o próprio papel nem se desativa, e id desconhecido dá 404', async () => {
    const cenario = await montar()
    const [eu] = (await (await cenario.aplicacao(enviar('GET', '/painel/equipe', undefined, cenario.cookie))).json()) as MembroAdminDto[]
    const base = { ...eu!, papel: 'ADMIN', ativo: true }
    const rebaixar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${eu!.id}`, { ...base, papel: 'BARBER' }, cenario.cookie))
    expect(rebaixar.status).toBe(409)
    const desativar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${eu!.id}`, { ...base, ativo: false }, cenario.cookie))
    expect(desativar.status).toBe(409)
    expect((await cenario.aplicacao(enviar('PUT', '/painel/equipe/nao-existe', base, cenario.cookie))).status).toBe(404)
  })

  it('membro desativado não consegue entrar', async () => {
    const cenario = await montar()
    const criado = (await (await incluir(cenario, novoBarbeiro())).json()) as MembroAdminDto
    await cenario.aplicacao(enviar('PUT', `/painel/equipe/${criado.id}`, pedidoDeEdicao({ ativo: false }), cenario.cookie))
    expect(await entrar(cenario.aplicacao, cenario.tenant, 'joao@casa.com', 'outra-senha-1')).toBe('')
  })
})

describe('equipe do painel: redefinir senha', () => {
  it('troca a senha: a antiga para de valer e a nova passa a valer', async () => {
    const cenario = await montar()
    const criado = (await (await incluir(cenario, novoBarbeiro())).json()) as MembroAdminDto
    const resposta = await cenario.aplicacao(enviar('POST', `/painel/equipe/${criado.id}/senha`, { novaSenha: 'senha-nova-99' }, cenario.cookie))
    expect(resposta.status).toBe(200)
    expect(await entrar(cenario.aplicacao, cenario.tenant, 'joao@casa.com', 'outra-senha-1')).toBe('')
    expect(await entrar(cenario.aplicacao, cenario.tenant, 'joao@casa.com', 'senha-nova-99')).toContain('bh_sessao=')
    expect((await cenario.aplicacao(enviar('POST', `/painel/equipe/${criado.id}/senha`, { novaSenha: 'curta' }, cenario.cookie))).status).toBe(400)
  })
})
