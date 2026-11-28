import { describe, expect, it } from 'vitest'
import type { AssinaturaDoPainelDto, MembroAdminDto, NovoMembroPedidoDto } from '../../../shared/contracts.ts'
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

function enviar(metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  return new Request(`http://localhost/api${caminho}`, { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function montar(funcionariosPermitidos?: number): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  repositorios.barbearias.itens[0]!.assinatura = {
    periodo: 'trimestral',
    inicio: new Date('2026-11-01T00:00:00Z'),
    validaAte: new Date('2027-02-01T00:00:00Z'),
    valores: { adminCentavos: 1000 },
    ...(funcionariosPermitidos === undefined ? {} : { funcionariosPermitidos }),
  }
  repositorios.sistema.chavePix = 'pix@dono.com'
  repositorios.sistema.valoresPadrao = { funcionarioCentavos: 500 }
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const login = await aplicacao(enviar('POST', '/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
  return { aplicacao, repositorios, cookie: { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' } }
}

const dias = [1, 2, 3].map((diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: { inicio: '12:00', fim: '13:00' } }))

const novoMembro = (email: string, extra: Partial<NovoMembroPedidoDto> = {}): NovoMembroPedidoDto => ({
  nome: 'João',
  email,
  papel: 'BARBER',
  ativo: true,
  atende: true,
  horarios: dias,
  folgas: [],
  permissoes: { recebeAvisos: false, confirmaContato: false },
  ...extra,
})

const incluir = (cenario: Cenario, pedido: NovoMembroPedidoDto) => cenario.aplicacao(enviar('POST', '/painel/equipe', pedido, cenario.cookie))

describe('assinatura do painel', () => {
  it('mostra valores (próprio vence o do sistema), validade, vagas e Pix', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    const dto = (await (await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).json()) as AssinaturaDoPainelDto
    expect(dto.chavePix).toBe('pix@dono.com')
    expect(dto.assinatura).toMatchObject({ periodo: 'trimestral', validaAte: '2027-02-01T00:00:00.000Z', funcionariosPermitidos: 2, funcionariosAtivos: 1 })
    expect(dto.assinatura?.valores).toEqual({ adminCentavos: 1000, funcionarioCentavos: 500 })
    expect(dto.assinatura?.mensalidadeCentavos).toBe(2000)
    expect(dto.assinatura?.totalDoPeriodoCentavos).toBe(6000)
  })

  it('só o admin abre a página', async () => {
    const cenario = await montar(1)
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'MANAGER'
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).status).toBe(403)
  })

  it('sem assinatura definida devolve null e o Pix', async () => {
    const cenario = await montar()
    delete cenario.repositorios.barbearias.itens[0]!.assinatura
    const dto = (await (await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).json()) as AssinaturaDoPainelDto
    expect(dto).toEqual({ assinatura: null, usuariosEmUso: 1, planoSolicitado: null, chavePix: 'pix@dono.com' })
  })
})

describe('pedido de plano', () => {
  const pedir = (cenario: Cenario, funcionarios: unknown) => cenario.aplicacao(enviar('POST', '/painel/assinatura/solicitacao', { funcionarios }, cenario.cookie))

  it('registra o pedido de um plano acima do atual e devolve a página com ele', async () => {
    const cenario = await montar(0)
    const resposta = await pedir(cenario, 2)
    expect(resposta.status).toBe(201)
    expect(((await resposta.json()) as AssinaturaDoPainelDto).planoSolicitado).toBe(2)
    expect(cenario.repositorios.barbearias.itens[0]!.solicitacaoDePlano?.funcionarios).toBe(2)
  })

  it('recusa plano igual ao atual, acima do teto ou que não é inteiro', async () => {
    const cenario = await montar(2)
    for (const ruim of [2, 4, -1, 1.5, '3', undefined]) expect((await pedir(cenario, ruim)).status).toBe(400)
    expect((await pedir(cenario, 3)).status).toBe(201)
  })

  it('descer de plano só com os funcionários ativos iguais aos do plano pedido', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    await incluir(cenario, novoMembro('b@casa.com'))
    const demais = await pedir(cenario, 1)
    expect(demais.status).toBe(409)
    expect(((await demais.json()) as { erro: { codigo: string } }).erro.codigo).toBe('FUNCIONARIOS_ATIVOS_DIFERENTES')
    expect((await pedir(cenario, 0)).status).toBe(409)
    cenario.repositorios.equipe.itens.find((m) => m.email === 'b@casa.com')!.ativo = false
    expect((await pedir(cenario, 1)).status).toBe(201)
  })

  it('descer com menos ativos que o plano pedido também é recusado', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    expect((await pedir(cenario, 1)).status).toBe(201)
    await cenario.aplicacao(enviar('DELETE', '/painel/assinatura/solicitacao', undefined, cenario.cookie))
    cenario.repositorios.equipe.itens.find((m) => m.email === 'a@casa.com')!.ativo = false
    expect((await pedir(cenario, 1)).status).toBe(409)
  })

  it('com pedido de descida em andamento não ativa ninguém até cancelar o pedido', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    await pedir(cenario, 1)
    expect(((await incluir(cenario, novoMembro('b@casa.com'))).status)).toBe(409)
    const cancelada = await cenario.aplicacao(enviar('DELETE', '/painel/assinatura/solicitacao', undefined, cenario.cookie))
    expect(((await cancelada.json()) as AssinaturaDoPainelDto).planoSolicitado).toBeNull()
    expect((await incluir(cenario, novoMembro('b@casa.com'))).status).toBe(201)
  })

  it('pedido de subida em andamento não trava a ativação dentro das vagas', async () => {
    const cenario = await montar(2)
    await pedir(cenario, 3)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(201)
  })

  it('sem assinatura o plano de partida é o Simples', async () => {
    const cenario = await montar()
    delete cenario.repositorios.barbearias.itens[0]!.assinatura
    expect((await pedir(cenario, 1)).status).toBe(201)
  })
})

describe('vagas de funcionário', () => {
  it('recusa o funcionário além das vagas (409) e não conta o admin', async () => {
    const cenario = await montar(1)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(201)
    const recusa = await incluir(cenario, novoMembro('b@casa.com'))
    expect(recusa.status).toBe(409)
    expect(((await recusa.json()) as { erro: { codigo: string } }).erro.codigo).toBe('LIMITE_DE_FUNCIONARIOS')
    expect(cenario.repositorios.equipe.itens).toHaveLength(2)
  })

  it('membro inativo não ocupa vaga, mas reativar além do limite é recusado', async () => {
    const cenario = await montar(1)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(201)
    expect((await incluir(cenario, novoMembro('b@casa.com', { ativo: false }))).status).toBe(201)
    const equipe = (await (await cenario.aplicacao(enviar('GET', '/painel/equipe', undefined, cenario.cookie))).json()) as MembroAdminDto[]
    const inativo = equipe.find((m) => m.email === 'b@casa.com')!
    const reativar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${inativo.id}`, { ...novoMembro('b@casa.com'), email: undefined, senha: undefined }, cenario.cookie))
    expect(reativar.status).toBe(409)
  })

  it('editar quem já ocupa vaga nunca é barrado', async () => {
    const cenario = await montar(1)
    await incluir(cenario, novoMembro('a@casa.com'))
    const equipe = (await (await cenario.aplicacao(enviar('GET', '/painel/equipe', undefined, cenario.cookie))).json()) as MembroAdminDto[]
    const atual = equipe.find((m) => m.email === 'a@casa.com')!
    const editar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${atual.id}`, { ...novoMembro('a@casa.com', { nome: 'João Silva' }), email: undefined, senha: undefined }, cenario.cookie))
    expect(editar.status).toBe(200)
  })

  it('plano Simples (0 funcionários) recusa qualquer funcionário e deixa só o admin', async () => {
    const cenario = await montar(0)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(409)
    expect((await incluir(cenario, novoMembro('b@casa.com', { ativo: false }))).status).toBe(201)
    const dto = (await (await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).json()) as AssinaturaDoPainelDto
    expect(dto.assinatura).toMatchObject({ funcionariosPermitidos: 0, funcionariosAtivos: 0, mensalidadeCentavos: 1000 })
  })

  it('sem vagas definidas (registro antigo) não há trava', async () => {
    const cenario = await montar()
    for (const email of ['a@casa.com', 'b@casa.com', 'c@casa.com']) expect((await incluir(cenario, novoMembro(email))).status).toBe(201)
  })
})
