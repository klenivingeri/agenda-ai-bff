import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendaDoPainelDto, AgendamentoDto, AgendamentoPainelDto, ErroApiDto, HorariosLivresDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { gerarHashDeSenha } from '../services/senha.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), dataEncryptionKey: 'ab'.repeat(32) }
const SENHA = 'senha-longa-1'
const CLIENTE = '11111111-1111-4111-8111-111111111111'
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

/** De ontem a daqui a 10 dias (data UTC basta: os testes agendam "amanhã"), dentro do limite de 62 dias. */
const periodo = `?data=${new Date(Date.now() - 86_400_000).toISOString().slice(0, 10)}&dias=10`

async function montar() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com', senha: SENHA })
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
      headers: { 'x-tenant-id': tenant, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }))
  const login = await chamar('POST', '/auth/login', { email: 'dono@casa.com', senha: SENHA })
  const admin = { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
  return { chamar, admin, repositorios, tenant, joao, cabelo }
}

type Cenario = Awaited<ReturnType<typeof montar>>

/** O cliente agenda o primeiro horário de amanhã; devolve o agendamento criado. */
async function agendarAmanha({ chamar, cabelo }: Cenario): Promise<AgendamentoDto> {
  const { dias } = (await (await chamar('GET', '/horarios?duracao=30')).json()) as HorariosLivresDto
  const corpo = { nome: 'Carlos', telefone: '5511999998888', inicio: dias[1]?.horarios[0]?.inicio, barbeiroId: null, pessoas: [{ nome: 'Eu', itens: [{ servicoId: cabelo._id.toHexString(), respostas: {} }] }] }
  return (await (await chamar('POST', '/agendamentos', corpo, { 'x-cliente-id': CLIENTE })).json()) as AgendamentoDto
}

async function lerAgenda(cenario: Cenario): Promise<AgendaDoPainelDto> {
  return (await (await cenario.chamar('GET', `/painel/agenda${periodo}`, undefined, cenario.admin)).json()) as AgendaDoPainelDto
}

describe('GET /painel/agenda', () => {
  it('devolve os barbeiros ativos que atendem, mesmo sem agendamento no período', async () => {
    const cenario = await montar()
    const { barbeiros, agendamentos } = await lerAgenda(cenario)
    expect(agendamentos).toEqual([])
    expect(barbeiros).toEqual([{ id: cenario.joao._id.toHexString(), nome: 'João' }])
  })

  it('não devolve barbeiros quando o cliente não escolhe o barbeiro (sem escolha, sem filtro)', async () => {
    const cenario = await montar()
    const configuracao = cenario.repositorios.configuracoes.itens[0]
    if (configuracao) configuracao.clienteEscolheBarbeiro = false
    expect((await lerAgenda(cenario)).barbeiros).toEqual([])
  })

  it('lista com cliente e telefone decifrado, as ações permitidas e o contador de pendências', async () => {
    const cenario = await montar()
    const criado = await agendarAmanha(cenario)
    const { agendamentos, pendentes, fusoHorario, hoje } = await lerAgenda(cenario)
    expect(pendentes).toBe(1)
    expect([fusoHorario, hoje]).toEqual(['America/Sao_Paulo', expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/)])
    expect(agendamentos[0]).toMatchObject({ codigo: criado.codigo, cliente: { nome: 'Carlos', telefone: '5511999998888' }, acoes: ['CONFIRMAR_CONTATO', 'CANCELAR'] })
  })

  it('o contador some para o barbeiro sem a permissão de avisos e volta com ela', async () => {
    const cenario = await montar()
    await agendarAmanha(cenario)
    const senhaHash = (await cenario.repositorios.equipe.buscarPorEmail(cenario.tenant, 'dono@casa.com'))?.senhaHash ?? ''
    cenario.joao.email = 'joao@casa.com'
    cenario.joao.senhaHash = senhaHash
    const login = await cenario.chamar('POST', '/auth/login', { email: 'joao@casa.com', senha: SENHA })
    const barbeiro = { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
    const ler = async () => ((await (await cenario.chamar('GET', `/painel/agenda${periodo}`, undefined, barbeiro)).json()) as AgendaDoPainelDto).pendentes
    expect(await ler()).toBeNull()
    cenario.joao.permissoes.recebeAvisos = true
    expect(await ler()).toBe(1)
  })

  it('exige sessão e período válido', async () => {
    const cenario = await montar()
    expect((await cenario.chamar('GET', `/painel/agenda${periodo}`)).status).toBe(401)
    expect((await cenario.chamar('GET', '/painel/agenda', undefined, cenario.admin)).status).toBe(400)
    expect((await cenario.chamar('GET', '/painel/agenda?data=2026-01-01&dias=100', undefined, cenario.admin)).status).toBe(400)
  })
})

describe('POST /painel/agendamentos/:codigo/acao', () => {
  it('confirmar contato confirma o agendamento e o cliente, e libera o botão nos próximos', async () => {
    const cenario = await montar()
    const criado = await agendarAmanha(cenario)
    const resposta = await cenario.chamar('POST', `/painel/agendamentos/${criado.codigo}/acao`, { acao: 'CONFIRMAR_CONTATO' }, cenario.admin)
    expect(resposta.status).toBe(200)
    expect((await resposta.json()) as AgendamentoPainelDto).toMatchObject({ status: 'CONFIRMED', contatoConfirmado: true, acoes: ['CONCLUIR', 'FALTOU', 'CANCELAR'] })
    const cliente = await cenario.repositorios.clientes.buscarPorClienteId(cenario.tenant, CLIENTE)
    expect(cliente?.contatoConfirmadoEm).toBeInstanceOf(Date)
    expect(cliente?.contatoConfirmadoPor).not.toBeNull()
  })

  it('recusa ação que o status não permite, com 409, e ação desconhecida, com 400', async () => {
    const cenario = await montar()
    const criado = await agendarAmanha(cenario)
    const aceitar = await cenario.chamar('POST', `/painel/agendamentos/${criado.codigo}/acao`, { acao: 'ACEITAR' }, cenario.admin)
    expect(aceitar.status).toBe(409)
    expect(((await aceitar.json()) as ErroApiDto).erro.codigo).toBe('ACAO_NAO_PERMITIDA')
    expect((await cenario.chamar('POST', `/painel/agendamentos/${criado.codigo}/acao`, { acao: 'VOAR' }, cenario.admin)).status).toBe(400)
  })

  it('concluir só depois de confirmado; cancelar pelo painel tira a pendência', async () => {
    const cenario = await montar()
    const criado = await agendarAmanha(cenario)
    const agir = (acao: string) => cenario.chamar('POST', `/painel/agendamentos/${criado.codigo}/acao`, { acao }, cenario.admin)
    expect((await agir('CONCLUIR')).status).toBe(409)
    expect((await agir('CANCELAR')).status).toBe(200)
    expect((await lerAgenda(cenario)).pendentes).toBe(0)
  })

  it('agendamento de mês já encerrado não se conclui (o resumo do mês não se reescreve), mas ainda pode faltar', async () => {
    const cenario = await montar()
    const criado = await agendarAmanha(cenario)
    const antigo = cenario.repositorios.agenda.itens[0]!
    antigo.status = 'CONFIRMED'
    antigo.blocos.forEach((bloco) => {
      bloco.inicio = new Date(Date.now() - 62 * 86_400_000)
      bloco.fim = new Date(bloco.inicio.getTime() + 1_800_000)
    })
    const agir = (acao: string) => cenario.chamar('POST', `/painel/agendamentos/${criado.codigo}/acao`, { acao }, cenario.admin)
    const concluir = await agir('CONCLUIR')
    expect(concluir.status).toBe(409)
    expect(((await concluir.json()) as ErroApiDto).erro.codigo).toBe('MES_ENCERRADO')
    expect(antigo.status).toBe('CONFIRMED')
    expect((await agir('FALTOU')).status).toBe(200)
  })

  it('código desconhecido dá 404 e sem sessão dá 401', async () => {
    const cenario = await montar()
    expect((await cenario.chamar('POST', '/painel/agendamentos/ZZZZZZ/acao', { acao: 'CANCELAR' }, cenario.admin)).status).toBe(404)
    expect((await cenario.chamar('POST', '/painel/agendamentos/ZZZZZZ/acao', { acao: 'CANCELAR' })).status).toBe(401)
  })
})

describe('prazo de liberação sem contato', () => {
  it('cancela ao ler a agenda o agendamento que passou do prazo', async () => {
    const cenario = await montar()
    const configuracao = await cenario.repositorios.configuracoes.buscar(cenario.tenant)
    if (!configuracao) throw new Error('configuração ausente')
    configuracao.prazoLiberacaoMin = 30
    const criado = await agendarAmanha(cenario)
    const guardado = cenario.repositorios.agenda.itens[0]
    if (guardado) guardado.criadoEm = new Date(Date.now() - 31 * 60_000)
    const { agendamentos, pendentes } = await lerAgenda(cenario)
    expect(agendamentos.find((item) => item.codigo === criado.codigo)?.status).toBe('CANCELLED')
    expect(pendentes).toBe(0)
  })
})

describe('POST /painel/agendamentos (a equipe agenda)', () => {
  /** Daqui a 40 dias, às 22:00 locais: fora do prazo do site e do expediente. */
  const dia = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10)

  const corpo = ({ joao, cabelo }: Cenario, extra: object = {}) => ({
    agendamentos: [{ nome: 'Padrinho', telefone: '', data: dia, hora: '22:00', barbeiroId: joao._id.toHexString(), itens: [{ servicoId: cabelo._id.toHexString(), respostas: {} }], ...extra }],
  })

  async function entrarComo(cenario: Cenario, papel: 'MANAGER' | 'BARBER'): Promise<{ cookie: string }> {
    const membro: MembroEquipeDoc = { ...cenario.joao, _id: new ObjectId(), email: `${papel.toLowerCase()}@x.com`, papel, senhaHash: await gerarHashDeSenha(SENHA) }
    cenario.repositorios.equipe.itens.push(membro)
    const login = await cenario.chamar('POST', '/auth/login', { email: membro.email, senha: SENHA })
    return { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
  }

  it('o admin agenda fora do prazo e do expediente, e o agendamento aparece confirmado na agenda', async () => {
    const cenario = await montar()
    const resposta = await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario), cenario.admin)
    expect(resposta.status).toBe(201)
    const { codigos } = (await resposta.json()) as { codigos: string[] }
    const agenda = (await (await cenario.chamar('GET', `/painel/agenda?data=${dia}&dias=2`, undefined, cenario.admin)).json()) as AgendaDoPainelDto
    expect(agenda.agendamentos.find((item) => item.codigo === codigos[0])).toMatchObject({ status: 'CONFIRMED', cliente: { nome: 'Padrinho', telefone: '' } })
  })

  it('o gerente também agenda', async () => {
    const cenario = await montar()
    const gerente = await entrarComo(cenario, 'MANAGER')
    expect((await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario), gerente)).status).toBe(201)
  })

  it('o barbeiro não agenda pelo painel', async () => {
    const cenario = await montar()
    const barbeiro = await entrarComo(cenario, 'BARBER')
    const resposta = await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario), barbeiro)
    expect(resposta.status).toBe(403)
    expect(cenario.repositorios.agenda.itens).toHaveLength(0)
  })

  it('sem login é 401, e telefone malformado é 400', async () => {
    const cenario = await montar()
    expect((await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario))).status).toBe(401)
    expect((await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario, { telefone: '123' }), cenario.admin)).status).toBe(400)
    expect((await cenario.chamar('POST', '/painel/agendamentos', { agendamentos: [] }, cenario.admin)).status).toBe(400)
    expect((await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario, { data: '2026-02-30' }), cenario.admin)).status).toBe(400)
    expect((await cenario.chamar('POST', '/painel/agendamentos', corpo(cenario, { hora: '25:00' }), cenario.admin)).status).toBe(400)
  })
})
