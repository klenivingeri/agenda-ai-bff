import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendamentoDto, ErroApiDto, HorariosLivresDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import { NOME_DO_COOKIE_DE_CLIENTE } from '../http/cookies.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { criarTokenDoCliente } from '../services/sessaoCliente.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), dataEncryptionKey: 'ab'.repeat(32), googleClientId: 'cliente-do-ambiente' }
const CLIENTE = '11111111-1111-4111-8111-111111111111'
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

async function montar() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const joao: MembroEquipeDoc = {
    _id: new ObjectId(), tenant, nome: 'João', email: 'j@x.com', senhaHash: 'x', papel: 'BARBER', ativo: true, atende: true,
    horarios: semana, folgas: [], permissoes: { recebeAvisos: false, confirmaContato: false }, criadoEm: new Date(),
  }
  const cabelo: ServicoDoc = { _id: new ObjectId(), tenant, categoriaId: new ObjectId(), subcategoria: null, nome: 'Cabelo', descricao: '', preco: 40, duracaoBaseMin: 30, ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [] }
  repositorios.equipe.itens.push(joao)
  repositorios.catalogo.servicos.push(cabelo)
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  const chamar = (metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Promise<Response> =>
    aplicacao(new Request(`http://localhost/api${caminho}`, {
      method: metodo,
      headers: { 'x-tenant-id': tenant, 'x-cliente-id': CLIENTE, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }))
  return { chamar, cabelo, tenant, repositorios }
}

async function primeiroHorarioDeAmanha(chamar: Awaited<ReturnType<typeof montar>>['chamar']): Promise<string> {
  const { dias } = (await (await chamar('GET', '/horarios?duracao=30')).json()) as HorariosLivresDto
  const inicio = dias[1]?.horarios[0]?.inicio
  if (!inicio) throw new Error('sem horário livre amanhã')
  return inicio
}

const corpoDoPedido = (servicoId: string, inicio: string, extra: Record<string, unknown> = {}) => ({
  nome: 'Carlos', telefone: '5511999998888', inicio, barbeiroId: null, pessoas: [{ nome: 'Eu', itens: [{ servicoId: servicoId.toString(), respostas: {} }] }], ...extra,
})

describe('POST /agendamentos com login exigido pelo admin', () => {
  const cookieDaConta = (tenant: string): string => `${NOME_DO_COOKIE_DE_CLIENTE}=${criarTokenDoCliente({ email: 'ana@x.com', nome: 'Ana', tenant, expiraEm: Math.floor(Date.now() / 1000) + 3600 }, ambiente.sessionSecret)}`

  it('recusa com 401 quem não entrou e agenda quem tem a conta Google', async () => {
    const { chamar, cabelo, tenant, repositorios } = await montar()
    const configuracao = repositorios.configuracoes.itens[0]
    if (configuracao) configuracao.exigeLoginParaAgendar = true
    const corpo = corpoDoPedido(cabelo._id.toHexString(), await primeiroHorarioDeAmanha(chamar))
    const semConta = await chamar('POST', '/agendamentos', corpo)
    expect(semConta.status).toBe(401)
    expect(((await semConta.json()) as ErroApiDto).erro.codigo).toBe('LOGIN_OBRIGATORIO')
    expect(repositorios.agenda.itens).toHaveLength(0)
    const comConta = await chamar('POST', '/agendamentos', corpo, { cookie: cookieDaConta(tenant) })
    expect(comConta.status).toBe(201)
  })
})

describe('POST /agendamentos e GET /agendamentos/:codigo', () => {
  it('agenda, responde 201 e o cliente consulta o status pelo código', async () => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    const resposta = await chamar('POST', '/agendamentos', corpoDoPedido(cabelo._id.toHexString(), inicio))
    expect(resposta.status).toBe(201)
    const criado = (await resposta.json()) as AgendamentoDto
    expect(criado).toMatchObject({ status: 'AWAITING_CONTACT', duracaoMin: 30, preco: 40 })
    const consulta = await chamar('GET', `/agendamentos/${criado.codigo.toLowerCase()}`)
    expect(consulta.status).toBe(200)
    expect(((await consulta.json()) as AgendamentoDto).codigo).toBe(criado.codigo)
  })

  it('o horário agendado some da listagem pública', async () => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    await chamar('POST', '/agendamentos', corpoDoPedido(cabelo._id.toHexString(), inicio))
    expect(await primeiroHorarioDeAmanha(chamar)).not.toBe(inicio)
  })

  it('outro navegador, ou código inexistente, recebe o mesmo 404', async () => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    const criado = (await (await chamar('POST', '/agendamentos', corpoDoPedido(cabelo._id.toHexString(), inicio))).json()) as AgendamentoDto
    const outro = await chamar('GET', `/agendamentos/${criado.codigo}`, undefined, { 'x-cliente-id': '22222222-2222-4222-8222-222222222222' })
    const inexistente = await chamar('GET', '/agendamentos/ZZZZZZ')
    expect([outro.status, inexistente.status]).toEqual([404, 404])
    expect(((await outro.json()) as ErroApiDto).erro.codigo).toBe('AGENDAMENTO_NAO_ENCONTRADO')
  })

  it('exige o ID do navegador e o tenant público', async () => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    const corpo = corpoDoPedido(cabelo._id.toHexString(), inicio)
    expect((await chamar('POST', '/agendamentos', corpo, { 'x-cliente-id': 'abc' })).status).toBe(400)
    expect((await chamar('POST', '/agendamentos', corpo, { 'x-tenant-id': '' })).status).toBe(400)
  })

  it.each([
    ['telefone curto', { telefone: '123' }, 'telefone'],
    ['nome vazio', { nome: ' ' }, 'nome'],
    ['sem pessoas', { pessoas: [] }, 'pessoas'],
    ['início ilegível', { inicio: 'amanhã' }, 'inicio'],
    ['barbeiro com formato errado', { barbeiroId: 'xyz' }, 'barbeiroId'],
  ])('recusa pedido com %s dizendo o campo', async (_caso, extra, campo) => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    const resposta = await chamar('POST', '/agendamentos', corpoDoPedido(cabelo._id.toHexString(), inicio, extra))
    expect(resposta.status).toBe(400)
    expect(((await resposta.json()) as ErroApiDto).erro.mensagem).toContain(`"${campo}"`)
  })

  it('lista os agendamentos do navegador e permite cancelar uma vez, liberando o horário', async () => {
    const { chamar, cabelo } = await montar()
    const inicio = await primeiroHorarioDeAmanha(chamar)
    const criado = (await (await chamar('POST', '/agendamentos', corpoDoPedido(cabelo._id.toHexString(), inicio))).json()) as AgendamentoDto
    expect(((await (await chamar('GET', '/agendamentos')).json()) as AgendamentoDto[]).map((item) => item.codigo)).toEqual([criado.codigo])
    const cancelado = await chamar('POST', `/agendamentos/${criado.codigo}/cancelar`, {})
    expect(((await cancelado.json()) as AgendamentoDto).status).toBe('CANCELLED')
    expect((await chamar('POST', `/agendamentos/${criado.codigo}/cancelar`, {})).status).toBe(409)
    expect(await primeiroHorarioDeAmanha(chamar)).toBe(inicio)
  })

  it('exige JSON no corpo', async () => {
    const { chamar } = await montar()
    const resposta = await chamar('POST', '/agendamentos', undefined)
    expect(resposta.status).toBe(415)
  })
})
