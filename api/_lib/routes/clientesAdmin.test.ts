import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { ClienteDetalheDto, ClientesPaginaDto } from '../../../shared/clientes.ts'
import type { StatusAgendamento } from '../../../shared/contracts.ts'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import type { AgendamentoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { cifrar, hashDoTelefone } from '../services/cifra.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const CHAVE = 'ab'.repeat(32)
const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste', dataEncryptionKey: CHAVE }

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

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const login = await aplicacao(enviar('POST', '/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
  return { aplicacao, repositorios, tenant, cookie: { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' } }
}

function semear(cenario: Cenario, clienteId: string, nome: string, telefone: string): void {
  cenario.repositorios.clientes.itens.push({
    _id: new ObjectId(),
    tenant: cenario.tenant,
    clienteId,
    nome,
    telefoneCifrado: cifrar(telefone, CHAVE),
    criadoEm: new Date('2026-01-01T12:00:00Z'),
  })
}

function semearAgendamento(cenario: Cenario, clienteId: string, codigo: string, status: StatusAgendamento, inicio: Date): void {
  const servico = { servicoId: new ObjectId(), nome: 'Cabelo', preco: 30, duracaoMin: 30, respostas: [] }
  const bloco = { pessoa: 'Eu', barbeiroId: null, inicio, fim: new Date(inicio.getTime() + 30 * 60_000), servicos: [servico] }
  const agendamento: AgendamentoDoc = { _id: new ObjectId(), tenant: cenario.tenant, codigo, clienteId, status, blocos: [bloco], duracaoMin: 30, preco: 30, criadoEm: inicio }
  cenario.repositorios.agenda.itens.push(agendamento)
}

const pedir = (cenario: Cenario, metodo: string, caminho: string, corpo?: unknown) => cenario.aplicacao(enviar(metodo, caminho, corpo, cenario.cookie))
const diasAtras = (dias: number): Date => new Date(Date.now() - dias * 24 * 60 * 60 * 1000)

describe('clientes do painel: acesso', () => {
  it('sem sessão dá 401, barbeiro dá 403 e gerente passa', async () => {
    const cenario = await montar()
    expect((await cenario.aplicacao(enviar('GET', '/painel/clientes'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    expect((await pedir(cenario, 'GET', '/painel/clientes')).status).toBe(403)
    cenario.repositorios.equipe.itens[0]!.papel = 'MANAGER'
    expect((await pedir(cenario, 'GET', '/painel/clientes')).status).toBe(200)
  })
})

describe('clientes do painel: listar e buscar', () => {
  it('lista em ordem alfabética com o telefone decifrado e só os do tenant', async () => {
    const cenario = await montar()
    semear(cenario, 'b', 'Bruno', '5511911112222')
    semear(cenario, 'a', 'Ana', '5511933334444')
    cenario.repositorios.clientes.itens.push({ ...cenario.repositorios.clientes.itens[0]!, tenant: 'outra', clienteId: 'x', nome: 'Intruso' })
    const { clientes, total } = (await (await pedir(cenario, 'GET', '/painel/clientes')).json()) as ClientesPaginaDto
    expect(clientes.map((cliente) => cliente.nome)).toEqual(['Ana', 'Bruno'])
    expect(total).toBe(2)
    expect(clientes[0]).toMatchObject({ clienteId: 'a', telefone: '5511933334444', verificado: false })
  })

  it('busca por parte do nome ou por parte do telefone, mesmo digitado com máscara', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana Souza', '5511933334444')
    semear(cenario, 'b', 'Bruno', '5511911112222')
    const nomes = async (busca: string) => ((await (await pedir(cenario, 'GET', `/painel/clientes?busca=${encodeURIComponent(busca)}`)).json()) as ClientesPaginaDto).clientes.map((c) => c.nome)
    expect(await nomes('souza')).toEqual(['Ana Souza'])
    expect(await nomes('(11) 91111')).toEqual(['Bruno'])
    expect(await nomes('zzz')).toEqual([])
  })
})

describe('clientes do painel: páginas', () => {
  async function pagina(cenario: Cenario, consulta: string): Promise<ClientesPaginaDto> {
    return (await (await pedir(cenario, 'GET', `/painel/clientes${consulta}`)).json()) as ClientesPaginaDto
  }

  async function comTrintaClientes(): Promise<Cenario> {
    const cenario = await montar()
    for (let i = 1; i <= 25; i++) semear(cenario, `c${i}`, `Cliente ${String(i).padStart(2, '0')}`, `55119${String(10000000 + i)}`)
    return cenario
  }

  it('a primeira página traz 10 nomes em ordem e diz quantas há', async () => {
    const primeira = await pagina(await comTrintaClientes(), '')
    expect(primeira.clientes.map((c) => c.nome)).toEqual(Array.from({ length: 10 }, (_, i) => `Cliente ${String(i + 1).padStart(2, '0')}`))
    expect(primeira).toMatchObject({ pagina: 1, totalDePaginas: 3, total: 25 })
  })

  it('as páginas seguintes continuam de onde parou e a última vem com o resto', async () => {
    const cenario = await comTrintaClientes()
    expect((await pagina(cenario, '?pagina=2')).clientes[0]?.nome).toBe('Cliente 11')
    const ultima = await pagina(cenario, '?pagina=3')
    expect(ultima.clientes.map((c) => c.nome)).toEqual(['Cliente 21', 'Cliente 22', 'Cliente 23', 'Cliente 24', 'Cliente 25'])
  })

  it('página além da última volta ajustada à última, e página inválida dá 400', async () => {
    const cenario = await comTrintaClientes()
    expect((await pagina(cenario, '?pagina=99')).pagina).toBe(3)
    expect((await pedir(cenario, 'GET', '/painel/clientes?pagina=0')).status).toBe(400)
    expect((await pedir(cenario, 'GET', '/painel/clientes?pagina=abc')).status).toBe(400)
  })

  it('a busca pagina só os que combinam', async () => {
    const resultado = await pagina(await comTrintaClientes(), '?busca=cliente%202')
    expect(resultado.total).toBe(6)
    expect(resultado).toMatchObject({ pagina: 1, totalDePaginas: 1 })
  })
})

describe('clientes do painel: detalhe', () => {
  it('traz o resumo e os agendamentos de todos os status dos últimos 6 meses em diante, com os futuros, sem os mais antigos', async () => {
    const cenario = await montar()
    semear(cenario, 'ana@x.com', 'Ana', '5511933334444')
    semearAgendamento(cenario, 'ana@x.com', 'AAA111', 'COMPLETED', diasAtras(10))
    semearAgendamento(cenario, 'ana@x.com', 'BBB222', 'COMPLETED', diasAtras(400))
    semearAgendamento(cenario, 'ana@x.com', 'CCC333', 'NO_SHOW', diasAtras(20))
    semearAgendamento(cenario, 'ana@x.com', 'DDD444', 'CANCELLED', diasAtras(30))
    semearAgendamento(cenario, 'ana@x.com', 'EEE555', 'CONFIRMED', diasAtras(-1))
    const detalhe = (await (await pedir(cenario, 'GET', `/painel/clientes/${encodeURIComponent('ana@x.com')}`)).json()) as ClienteDetalheDto
    expect(detalhe.resumo).toEqual({ total: 5, concluidos: 2, faltas: 1, cancelados: 1 })
    expect(detalhe.agendamentos.map((item) => item.status)).toEqual(['CONFIRMED', 'COMPLETED', 'NO_SHOW', 'CANCELLED'])
    expect(new Date(detalhe.agendamentos[0]!.inicio).getTime()).toBeCloseTo(diasAtras(-1).getTime(), -4)
    expect(detalhe.hoje).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(detalhe.fusoHorario).toBe('America/Sao_Paulo')
  })

  it('cliente que não existe dá 404', async () => {
    expect((await pedir(await montar(), 'GET', '/painel/clientes/nao-existe')).status).toBe(404)
  })
})

describe('clientes do painel: editar', () => {
  it('troca o nome e mantém o telefone', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    const resposta = await pedir(cenario, 'PUT', '/painel/clientes/a', { nome: 'Ana Maria', telefone: '5511933334444' })
    // Cliente sem e-mail não tem o selo de verificado.
    expect(await resposta.json()).toMatchObject({ nome: 'Ana Maria', telefone: '5511933334444', verificado: false })
  })

  it('telefone novo é gravado cifrado', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    const resposta = await pedir(cenario, 'PUT', '/painel/clientes/a', { nome: 'Ana', telefone: '5511955556666' })
    expect(await resposta.json()).toMatchObject({ telefone: '5511955556666', verificado: false })
    const guardado = cenario.repositorios.clientes.itens[0]!
    expect(guardado.telefoneCifrado).not.toContain('5511955556666')
    expect(guardado.telefoneHash).toBe(hashDoTelefone('5511955556666', CHAVE))
  })

  it('recusa telefone fora do formato e nome vazio, sem alterar nada', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    expect((await pedir(cenario, 'PUT', '/painel/clientes/a', { nome: 'Ana', telefone: '(11) 9999' })).status).toBe(400)
    expect((await pedir(cenario, 'PUT', '/painel/clientes/a', { nome: '  ', telefone: '5511955556666' })).status).toBe(400)
    expect(cenario.repositorios.clientes.itens[0]!.nome).toBe('Ana')
  })
})

describe('clientes do painel: cadastrar', () => {
  it('cria o cliente com UUID próprio, telefone e e-mail cifrados, e ele aparece na lista decifrado', async () => {
    const cenario = await montar()
    const resposta = await pedir(cenario, 'POST', '/painel/clientes', { nome: 'Bia', telefone: '5511955556666', email: ' Bia@Exemplo.com ' })
    expect(resposta.status).toBe(201)
    expect(await resposta.json()).toMatchObject({ nome: 'Bia', telefone: '5511955556666', email: 'bia@exemplo.com', verificado: false })
    const guardado = cenario.repositorios.clientes.itens[0]!
    expect(guardado.clienteId).toMatch(/^[0-9a-f-]{36}$/)
    expect(guardado.telefoneCifrado).not.toContain('5511955556666')
    expect(guardado.telefoneHash).toBe(hashDoTelefone('5511955556666', CHAVE))
    expect(guardado.emailCifrado).not.toContain('bia@exemplo.com')
    const { clientes } = (await (await pedir(cenario, 'GET', '/painel/clientes')).json()) as ClientesPaginaDto
    expect(clientes[0]).toMatchObject({ nome: 'Bia', email: 'bia@exemplo.com' })
  })

  it('o e-mail é opcional: sem ele nada é guardado e o campo volta vazio', async () => {
    const cenario = await montar()
    const resposta = await pedir(cenario, 'POST', '/painel/clientes', { nome: 'Caio', telefone: '5511955556666' })
    expect(await resposta.json()).toMatchObject({ email: '' })
    expect(cenario.repositorios.clientes.itens[0]!.emailCifrado).toBeUndefined()
  })

  it('recusa e-mail inválido, telefone fora do formato e nome vazio, sem criar nada', async () => {
    const cenario = await montar()
    expect((await pedir(cenario, 'POST', '/painel/clientes', { nome: 'Caio', telefone: '5511955556666', email: 'sem-arroba' })).status).toBe(400)
    expect((await pedir(cenario, 'POST', '/painel/clientes', { nome: 'Caio', telefone: '(11) 9999' })).status).toBe(400)
    expect((await pedir(cenario, 'POST', '/painel/clientes', { nome: ' ', telefone: '5511955556666' })).status).toBe(400)
    expect(cenario.repositorios.clientes.itens).toHaveLength(0)
  })

  it('barbeiro não cadastra (403)', async () => {
    const cenario = await montar()
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    expect((await pedir(cenario, 'POST', '/painel/clientes', { nome: 'Caio', telefone: '5511955556666' })).status).toBe(403)
  })
})

describe('clientes do painel: editar e-mail', () => {
  it('grava, troca e apaga o e-mail ao editar', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    const base = { nome: 'Ana', telefone: '5511933334444' }
    expect(await (await pedir(cenario, 'PUT', '/painel/clientes/a', { ...base, email: 'ana@x.com' })).json()).toMatchObject({ email: 'ana@x.com' })
    expect(await (await pedir(cenario, 'PUT', '/painel/clientes/a', { ...base, email: 'ana@y.com' })).json()).toMatchObject({ email: 'ana@y.com' })
    expect(await (await pedir(cenario, 'PUT', '/painel/clientes/a', { ...base, email: '' })).json()).toMatchObject({ email: '' })
    expect(cenario.repositorios.clientes.itens[0]!.emailCifrado).toBeUndefined()
  })
})

describe('clientes do painel: excluir', () => {
  it('com agendamento ativo não exclui (409) e nada é apagado', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    semearAgendamento(cenario, 'a', 'AAA111', 'CONFIRMED', diasAtras(-2))
    const resposta = await pedir(cenario, 'DELETE', '/painel/clientes/a')
    expect(resposta.status).toBe(409)
    expect(cenario.repositorios.clientes.itens).toHaveLength(1)
  })

  it('sem agendamento ativo apaga o cadastro e mantém o histórico', async () => {
    const cenario = await montar()
    semear(cenario, 'a', 'Ana', '5511933334444')
    semearAgendamento(cenario, 'a', 'AAA111', 'COMPLETED', diasAtras(5))
    expect((await pedir(cenario, 'DELETE', '/painel/clientes/a')).status).toBe(200)
    expect(cenario.repositorios.clientes.itens).toHaveLength(0)
    expect(cenario.repositorios.agenda.itens).toHaveLength(1)
    expect((await pedir(cenario, 'DELETE', '/painel/clientes/a')).status).toBe(404)
  })
})
