import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendamentoDto, ErroApiDto, PerfilClienteDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { AgendamentoDoc, ClienteDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { cifrar, decifrar } from '../services/cifra.ts'
import type { VerificadorGoogle } from '../services/googleVerificador.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const CHAVE = 'ab'.repeat(32)
const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), dataEncryptionKey: CHAVE, googleClientId: 'cliente-do-ambiente' }
const NAVEGADOR = '11111111-1111-4111-8111-111111111111'
const OUTRO_NAVEGADOR = '22222222-2222-4222-8222-222222222222'

/** Verificador fake: "ana" é uma credencial válida; qualquer outra é recusada como o Google recusaria. */
const verificarGoogle: VerificadorGoogle = async (credencial) => {
  if (credencial === 'ana') return { email: 'ana@x.com', nome: 'Ana Google', sub: 'sub-ana' }
  throw new ErroHttp(401, 'CREDENCIAL_GOOGLE_INVALIDA', 'Credencial do Google inválida.')
}

function clienteDoNavegador(tenant: string): ClienteDoc {
  return {
    _id: new ObjectId(), tenant, clienteId: NAVEGADOR, nome: 'Ana', telefoneCifrado: cifrar('5511999998888', CHAVE),
    criadoEm: new Date(),
  }
}

function agendamentoDoNavegador(tenant: string): AgendamentoDoc {
  const inicio = new Date(Date.now() + 86_400_000)
  const fim = new Date(inicio.getTime() + 1_800_000)
  const bloco = { pessoa: 'Eu', barbeiroId: null, inicio, fim, servicos: [] }
  return { _id: new ObjectId(), tenant, codigo: 'ABC234', clienteId: NAVEGADOR, status: 'CONFIRMED', blocos: [bloco], duracaoMin: 30, preco: 40, criadoEm: new Date() }
}

async function montar(comGoogle = true) {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  repositorios.clientes.itens.push(clienteDoNavegador(tenant))
  repositorios.agenda.itens.push(agendamentoDoNavegador(tenant))
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: comGoogle ? verificarGoogle : undefined })
  const chamar = (metodo: string, caminho: string, cabecalhos: Record<string, string>, corpo?: unknown): Promise<Response> =>
    aplicacao(new Request(`http://localhost/api${caminho}`, {
      method: metodo,
      headers: { 'x-tenant-id': tenant, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }))
  return { chamar, repositorios }
}

const cookieDe = (resposta: Response): string => (resposta.headers.get('set-cookie') ?? '').split(';')[0] ?? ''

describe('login Google do cliente', () => {
  it('o cadastro do navegador passa para a conta (ID próprio, e-mail cifrado): agendamentos, telefone e selo valem em outro aparelho', async () => {
    const { chamar, repositorios } = await montar()
    const entrada = await chamar('POST', '/cliente/entrar', { 'x-cliente-id': NAVEGADOR }, { credencial: 'ana' })
    expect(entrada.status).toBe(200)
    expect(await entrada.json()).toMatchObject({ conta: { email: 'ana@x.com' }, telefone: '5511999998888', verificado: true })
    const [conta] = repositorios.clientes.itens
    expect(repositorios.clientes.itens).toHaveLength(1)
    expect(conta?.clienteId).toMatch(/^conta-[0-9a-f-]{36}$/)
    expect(conta?.googleSub).toBe('sub-ana')
    expect(decifrar(conta?.emailCifrado ?? '', CHAVE)).toBe('ana@x.com')

    const cookie = cookieDe(entrada)
    const lista = await chamar('GET', '/agendamentos', { 'x-cliente-id': OUTRO_NAVEGADOR, cookie })
    expect(((await lista.json()) as AgendamentoDto[]).map((item) => item.codigo)).toEqual(['ABC234'])
    const semConta = await chamar('GET', '/agendamentos', { 'x-cliente-id': OUTRO_NAVEGADOR })
    expect(await semConta.json()).toEqual([])
  })

  it('une com a conta que já existia, mantendo a confirmação que o navegador trouxe', async () => {
    const { chamar, repositorios } = await montar()
    const existente = { ...clienteDoNavegador(repositorios.clientes.itens[0]?.tenant ?? ''), clienteId: 'conta-existente', nome: 'Ana da conta', googleSub: 'sub-ana' }
    repositorios.clientes.itens.push(existente)
    const entrada = await chamar('POST', '/cliente/entrar', { 'x-cliente-id': NAVEGADOR }, { credencial: 'ana' })
    expect(await entrada.json()).toMatchObject({ nome: 'Ana da conta', verificado: true })
    expect(repositorios.clientes.itens.map((item) => item.clienteId)).toEqual(['conta-existente'])
  })

  it('entrar de novo reaproveita a conta (mesmo ID), e o selo vem do googleSub', async () => {
    const { chamar, repositorios } = await montar()
    await chamar('POST', '/cliente/entrar', { 'x-cliente-id': NAVEGADOR }, { credencial: 'ana' })
    const clienteId = repositorios.clientes.itens[0]?.clienteId
    const segunda = await chamar('POST', '/cliente/entrar', { 'x-cliente-id': OUTRO_NAVEGADOR }, { credencial: 'ana' })
    expect(await segunda.json()).toMatchObject({ telefone: '5511999998888', verificado: true })
    expect(repositorios.clientes.itens.map((item) => item.clienteId)).toEqual([clienteId])
  })

  it('o ID da conta não vale como ID de navegador no cabeçalho', async () => {
    const { chamar, repositorios } = await montar()
    await chamar('POST', '/cliente/entrar', { 'x-cliente-id': NAVEGADOR }, { credencial: 'ana' })
    const resposta = await chamar('GET', '/agendamentos', { 'x-cliente-id': repositorios.clientes.itens[0]?.clienteId ?? '' })
    expect(resposta.status).toBe(400)
  })

  it('recusa credencial inválida e não grava cookie', async () => {
    const { chamar } = await montar()
    const resposta = await chamar('POST', '/cliente/entrar', { 'x-cliente-id': NAVEGADOR }, { credencial: 'forjada' })
    expect(resposta.status).toBe(401)
    expect(((await resposta.json()) as ErroApiDto).erro.codigo).toBe('CREDENCIAL_GOOGLE_INVALIDA')
    expect(resposta.headers.get('set-cookie')).toBeNull()
  })

  it('valida a credencial contra o client ID da barbearia, e não contra o do ambiente', async () => {
    const repositorios = new FakeRepositorios()
    const tenant = await criarTenant(repositorios, { nome: 'Casa' })
    const barbearia = repositorios.barbearias.itens[0]
    if (barbearia) barbearia.googleClientId = 'cliente-da-barbearia'
    const usados: string[] = []
    const registrador: VerificadorGoogle = async (credencial, clientId) => {
      usados.push(clientId)
      return verificarGoogle(credencial, clientId)
    }
    const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: registrador })
    const corpo = JSON.stringify({ credencial: 'ana' })
    const cabecalhos = { 'x-tenant-id': tenant, 'x-cliente-id': NAVEGADOR, 'content-type': 'application/json' }
    await aplicacao(new Request('http://localhost/api/cliente/entrar', { method: 'POST', headers: cabecalhos, body: corpo }))
    expect(usados).toEqual(['cliente-da-barbearia'])
  })

  it('responde 503 quando o Google não está configurado', async () => {
    const { chamar } = await montar(false)
    const resposta = await chamar('POST', '/cliente/entrar', {}, { credencial: 'ana' })
    expect(resposta.status).toBe(503)
  })

  it('o perfil sem conta mostra o cadastro, mas sem selo: só e-mail verifica; sair apaga o cookie', async () => {
    const { chamar } = await montar()
    const perfil = (await (await chamar('GET', '/cliente/perfil', { 'x-cliente-id': NAVEGADOR })).json()) as PerfilClienteDto
    expect(perfil).toEqual({ conta: null, nome: 'Ana', telefone: '5511999998888', verificado: false })
    const saida = await chamar('POST', '/cliente/sair', {})
    expect(saida.headers.get('set-cookie')).toContain('Max-Age=0')
  })
})
