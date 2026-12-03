import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import { MARCAS } from '../../../shared/marcas.ts'
import type { AgendamentoDto, HorariosLivresDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), dataEncryptionKey: 'ab'.repeat(32), googleClientId: 'cliente-do-ambiente' }
const CLIENTE = '11111111-1111-4111-8111-111111111111'
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

/** Duas barbearias no mesmo processo, com contadores de quantas vezes o banco foi consultado para o site, os horários e as estatísticas. */
async function montar() {
  const repositorios = new FakeRepositorios()
  const consultas = { site: 0, horarios: 0, estatisticas: 0 }
  const listarCategorias = repositorios.catalogo.listarCategoriasAtivas.bind(repositorios.catalogo)
  repositorios.catalogo.listarCategoriasAtivas = async (tenant) => { consultas.site += 1; return listarCategorias(tenant) }
  const listarOcupacoes = repositorios.agenda.listarOcupacoes.bind(repositorios.agenda)
  repositorios.agenda.listarOcupacoes = async (...argumentos) => { consultas.horarios += 1; return listarOcupacoes(...argumentos) }
  const listarConcluidos = repositorios.agenda.listarConcluidosNoPeriodo.bind(repositorios.agenda)
  repositorios.agenda.listarConcluidosNoPeriodo = async (...argumentos) => { consultas.estatisticas += 1; return listarConcluidos(...argumentos) }

  const preparar = async (nome: string) => {
    const tenant = await criarTenant(repositorios, { nome })
    const joao: MembroEquipeDoc = { _id: new ObjectId(), tenant, nome: 'João', email: `j@${tenant}.com`, papel: 'BARBER', ativo: true, atende: true, horarios: semana, folgas: [], permissoes: { recebeAvisos: false }, criadoEm: new Date() }
    const cabelo: ServicoDoc = { _id: new ObjectId(), tenant, categoriaId: new ObjectId(), subcategoria: null, nome: 'Cabelo', descricao: '', preco: 40, duracaoBaseMin: 30, ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [] }
    repositorios.equipe.itens.push(joao)
    repositorios.catalogo.servicos.push(cabelo)
    await criarAdmin(repositorios, { tenant, nome: 'Dono', email: `dono@${tenant}.com` })
    return { tenant, cabelo }
  }
  const [a, b] = [await preparar('Casa A'), await preparar('Casa B')]
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const chamar = (tenant: string, metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Promise<Response> =>
    aplicacao(new Request(`http://localhost/api${caminho}`, {
      method: metodo,
      headers: { 'x-tenant-id': tenant, 'x-cliente-id': CLIENTE, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }))
  const entrarComoAdmin = async (tenant: string): Promise<Record<string, string>> => {
    const login = await chamar(tenant, 'POST', '/auth/google', { credencial: `dono@${tenant}.com` })
    return { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
  }
  return { a, b, chamar, consultas, entrarComoAdmin }
}

describe('cache das leituras públicas', () => {
  it('o site de uma barbearia vai ao banco uma vez para todos os clientes, e o ETag vale até o conteúdo mudar', async () => {
    const { a, chamar, consultas } = await montar()
    const primeira = await chamar(a.tenant, 'GET', '/site')
    for (let i = 0; i < 50; i++) await chamar(a.tenant, 'GET', '/site')
    expect(consultas.site).toBe(1)
    const etag = primeira.headers.get('etag')!
    const segunda = await chamar(a.tenant, 'GET', '/site', undefined, { 'if-none-match': etag })
    expect(segunda.status).toBe(304)
    expect(await segunda.text()).toBe('')
  })

  it('cada barbearia tem o seu site e o cache de uma não aparece na outra', async () => {
    const { a, b, chamar, consultas } = await montar()
    const siteA = (await (await chamar(a.tenant, 'GET', '/site')).json()) as { nome: string }
    const siteB = (await (await chamar(b.tenant, 'GET', '/site')).json()) as { nome: string }
    expect([siteA.nome, siteB.nome]).toEqual(['Casa A', 'Casa B'])
    expect(consultas.site).toBe(2)
  })

  it('o painel de uma barbearia limpa o cache dela e não o da outra', async () => {
    const { a, b, chamar, consultas, entrarComoAdmin } = await montar()
    const cookieA = await entrarComoAdmin(a.tenant)
    await chamar(a.tenant, 'GET', '/site')
    await chamar(b.tenant, 'GET', '/site')
    await chamar(a.tenant, 'GET', '/horarios?duracao=30')
    await chamar(b.tenant, 'GET', '/horarios?duracao=30')
    const antes = { ...consultas }
    const resposta = await chamar(a.tenant, 'PUT', '/auth/tema', { cor: MARCAS[0]!.cor }, cookieA)
    expect(resposta.status).toBe(200)
    await chamar(b.tenant, 'GET', '/site')
    await chamar(b.tenant, 'GET', '/horarios?duracao=30')
    expect(consultas).toEqual(antes)
    await chamar(a.tenant, 'GET', '/site')
    await chamar(a.tenant, 'GET', '/horarios?duracao=30')
    expect(consultas).toEqual({ ...antes, site: antes.site + 1, horarios: antes.horarios + 1 })
  })

  it('um agendamento limpa só os horários da barbearia dele: o site dela e a outra barbearia seguem em cache', async () => {
    const { a, b, chamar, consultas } = await montar()
    const horarios = async (tenant: string) => (await (await chamar(tenant, 'GET', '/horarios?duracao=30')).json()) as HorariosLivresDto
    await chamar(a.tenant, 'GET', '/site')
    await horarios(b.tenant)
    const inicio = (await horarios(a.tenant)).dias[1]?.horarios[0]?.inicio
    expect(inicio).toBeTruthy()
    const antes = { ...consultas }
    const corpo = { nome: 'Carlos', telefone: '5511999998888', inicio, barbeiroId: null, pessoas: [{ nome: 'Eu', itens: [{ servicoId: a.cabelo._id.toHexString(), respostas: {} }] }] }
    const criado = await chamar(a.tenant, 'POST', '/agendamentos', corpo)
    expect(criado.status).toBe(201)
    expect(((await criado.json()) as AgendamentoDto).codigo).toBeTruthy()
    const depois = await horarios(a.tenant)
    expect(depois.dias[1]?.horarios.some((horario) => horario.inicio === inicio)).toBe(false)
    await chamar(a.tenant, 'GET', '/site')
    await horarios(b.tenant)
    expect(consultas.site).toBe(antes.site)
    expect(consultas.horarios).toBeGreaterThan(antes.horarios)
    const horariosDeB = consultas.horarios
    await horarios(b.tenant)
    expect(consultas.horarios).toBe(horariosDeB)
  })

  it('as estatísticas de uma barbearia vão ao banco uma vez; o painel dela as limpa, a outra barbearia e o cliente não', async () => {
    const { a, b, chamar, consultas, entrarComoAdmin } = await montar()
    const [cookieA, cookieB] = [await entrarComoAdmin(a.tenant), await entrarComoAdmin(b.tenant)]
    const pedir = (tenant: string, cookie: Record<string, string>) => chamar(tenant, 'GET', '/painel/servicos/estatisticas', undefined, cookie)
    expect((await pedir(a.tenant, cookieA)).status).toBe(200)
    const porLeitura = consultas.estatisticas
    expect(porLeitura).toBeGreaterThan(0)
    for (let i = 0; i < 20; i++) await pedir(a.tenant, cookieA)
    expect(consultas.estatisticas).toBe(porLeitura)
    await pedir(b.tenant, cookieB)
    expect(consultas.estatisticas).toBe(porLeitura * 2)
    await chamar(a.tenant, 'POST', '/agendamentos', { nome: 'x' })
    await pedir(a.tenant, cookieA)
    expect(consultas.estatisticas).toBe(porLeitura * 2)
    expect((await chamar(b.tenant, 'PUT', '/auth/tema', { cor: MARCAS[0]!.cor }, cookieB)).status).toBe(200)
    await pedir(a.tenant, cookieA)
    expect(consultas.estatisticas).toBe(porLeitura * 2)
    await pedir(b.tenant, cookieB)
    expect(consultas.estatisticas).toBe(porLeitura * 3)
  })
})
