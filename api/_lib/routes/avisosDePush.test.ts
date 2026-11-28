import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendamentoDto, HorariosLivresDto, NotificacaoEquipe } from '../../../shared/contracts.ts'
import type { Ambiente } from '../ambiente.ts'
import { criarAplicacao } from '../aplicacao.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { gerarChavesVapid } from '../services/push/chavesVapid.ts'
import type { AvisoDePush, TransportePush } from '../services/push/envio.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const CLIENTE = '11111111-1111-4111-8111-111111111111'
const par = gerarChavesVapid()
const ambientePadrao: Ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste', dataEncryptionKey: 'ab'.repeat(32), vapidPublicKey: par.publica, vapidPrivateKey: par.privada, vapidSubject: 'mailto:contato@casa.com' }
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))
const aparelho = (endpoint: string) => ({ endpoint, keys: { p256dh: 'chave', auth: 'segredo' } })

interface OpcoesDoCenario {
  notificacoes?: NotificacaoEquipe
  modo?: 'AUTO' | 'MANUAL'
  /** Erro que o serviço de push devolve a cada envio. */
  falha?: unknown
  ambiente?: Ambiente
}

async function montar(opcoes: OpcoesDoCenario = {}) {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const joao: MembroEquipeDoc = {
    _id: new ObjectId(), tenant, nome: 'João', email: 'j@x.com', papel: 'BARBER', ativo: true, atende: true,
    horarios: semana, folgas: [], permissoes: { recebeAvisos: false, confirmaContato: false }, criadoEm: new Date(),
  }
  const cabelo: ServicoDoc = { _id: new ObjectId(), tenant, categoriaId: new ObjectId(), subcategoria: null, nome: 'Cabelo', descricao: '', preco: 40, duracaoBaseMin: 30, ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [] }
  repositorios.equipe.itens.push(joao)
  repositorios.catalogo.servicos.push(cabelo)
  const configuracao = repositorios.configuracoes.itens[0]
  if (configuracao) Object.assign(configuracao, { notificacoes: opcoes.notificacoes ?? 'TODOS', modoConfirmacao: opcoes.modo ?? 'AUTO' })
  const envios: { endpoint: string; aviso: AvisoDePush }[] = []
  const transportarPush: TransportePush = async (inscricao, aviso) => {
    if (opcoes.falha) throw opcoes.falha
    envios.push({ endpoint: inscricao.endpoint, aviso })
  }
  const aplicacao = criarAplicacao({ ambiente: opcoes.ambiente ?? ambientePadrao, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste, transportarPush })
  const chamar = (metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Promise<Response> =>
    aplicacao(new Request(`http://localhost/api${caminho}`, {
      method: metodo,
      headers: { 'x-tenant-id': tenant, ...(corpo === undefined ? {} : { 'content-type': 'application/json' }), ...cabecalhos },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    }))
  const login = await chamar('POST', '/auth/google', { credencial: 'dono@casa.com' })
  const admin = { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
  return { chamar, admin, repositorios, tenant, joao, cabelo, envios }
}

type Cenario = Awaited<ReturnType<typeof montar>>

/** O cliente agenda o primeiro horário de amanhã. */
async function agendar({ chamar, cabelo }: Cenario): Promise<AgendamentoDto> {
  const { dias } = (await (await chamar('GET', '/horarios?duracao=30')).json()) as HorariosLivresDto
  const corpo = { nome: 'Carlos', telefone: '5511999998888', inicio: dias[1]?.horarios[0]?.inicio, barbeiroId: null, pessoas: [{ nome: 'Eu', itens: [{ servicoId: cabelo._id.toHexString(), respostas: {} }] }] }
  return (await (await chamar('POST', '/agendamentos', corpo, { 'x-cliente-id': CLIENTE })).json()) as AgendamentoDto
}

const inscreverEquipe = (cenario: Cenario, endpoint: string) => cenario.chamar('POST', '/painel/push/inscricoes', aparelho(endpoint), cenario.admin)
const inscreverCliente = (cenario: Cenario, endpoint: string) => cenario.chamar('POST', '/push/inscricoes', aparelho(endpoint), { 'x-cliente-id': CLIENTE })

describe('POST /painel/push/inscricoes', () => {
  it('guarda o aparelho de quem está logado como EQUIPE, com o tenant da sessão', async () => {
    const cenario = await montar()
    expect((await inscreverEquipe(cenario, 'https://push.exemplo.com/a')).status).toBe(201)
    const [inscricao] = cenario.repositorios.inscricoesPush.itens
    expect(inscricao).toMatchObject({ tenant: cenario.tenant, tipo: 'EQUIPE', endpoint: 'https://push.exemplo.com/a' })
    expect(inscricao?.donoId).toMatch(/^[0-9a-f]{24}$/)
  })

  it('exige sessão do painel', async () => {
    const cenario = await montar()
    expect((await cenario.chamar('POST', '/painel/push/inscricoes', aparelho('https://push.exemplo.com/a'))).status).toBe(401)
  })
})

describe('aviso da equipe ao criar um agendamento', () => {
  it('em "todos", avisa quem recebe avisos e não o barbeiro sem a permissão', async () => {
    const cenario = await montar({ notificacoes: 'TODOS' })
    await inscreverEquipe(cenario, 'https://push.exemplo.com/admin')
    cenario.repositorios.inscricoesPush.itens.push({ _id: new ObjectId(), tenant: cenario.tenant, tipo: 'EQUIPE', donoId: cenario.joao._id.toHexString(), endpoint: 'https://push.exemplo.com/joao', chaveP256dh: 'c', chaveAuth: 'a', criadoEm: new Date() })
    await agendar(cenario)
    expect(cenario.envios).toHaveLength(1)
    expect(cenario.envios[0]).toMatchObject({ endpoint: 'https://push.exemplo.com/admin', aviso: { titulo: 'Novo agendamento', url: '/painel' } })
    expect(cenario.envios[0]?.aviso.corpo).toContain('Carlos')
  })

  it('em "só quando precisa confirmar o contato", avisa o cliente novo mas não o que já tem contato confirmado', async () => {
    const cenario = await montar({ notificacoes: 'PRECISA_CONFIRMAR_CONTATO' })
    await inscreverEquipe(cenario, 'https://push.exemplo.com/admin')
    await agendar(cenario)
    expect(cenario.envios).toHaveLength(1)
    const cadastro = cenario.repositorios.clientes.itens.find((item) => item.clienteId === CLIENTE)
    if (cadastro) cadastro.contatoConfirmadoEm = new Date()
    await agendar(cenario)
    expect(cenario.envios).toHaveLength(1)
  })

  it('o push que falha não derruba o agendamento', async () => {
    const cenario = await montar({ falha: new Error('rede') })
    await inscreverEquipe(cenario, 'https://push.exemplo.com/admin')
    expect((await agendar(cenario)).codigo).toBeTruthy()
  })

  it('remove o aparelho que o serviço de push recusou com 410', async () => {
    const cenario = await montar({ falha: { statusCode: 410 } })
    await inscreverEquipe(cenario, 'https://push.exemplo.com/admin')
    await agendar(cenario)
    expect(cenario.repositorios.inscricoesPush.itens).toEqual([])
  })

  it('sem o contato VAPID configurado, não envia nada', async () => {
    const cenario = await montar({ ambiente: { ...ambientePadrao, vapidSubject: undefined } })
    await inscreverEquipe(cenario, 'https://push.exemplo.com/admin')
    await agendar(cenario)
    expect(cenario.envios).toEqual([])
  })
})

describe('aviso do cliente ao aceitar', () => {
  it('avisa os aparelhos do cliente quando a equipe aceita, e só então', async () => {
    const cenario = await montar({ modo: 'MANUAL' })
    await inscreverCliente(cenario, 'https://push.exemplo.com/cliente')
    const agendamento = await agendar(cenario)
    expect(cenario.envios).toEqual([])
    const resposta = await cenario.chamar('POST', `/painel/agendamentos/${agendamento.codigo}/acao`, { acao: 'ACEITAR' }, cenario.admin)
    expect(resposta.status).toBe(200)
    expect(cenario.envios).toHaveLength(1)
    expect(cenario.envios[0]).toMatchObject({ endpoint: 'https://push.exemplo.com/cliente', aviso: { titulo: 'Horário confirmado', url: `/agendamento/${agendamento.codigo}` } })
  })

  it('recusar não avisa o cliente', async () => {
    const cenario = await montar({ modo: 'MANUAL' })
    await inscreverCliente(cenario, 'https://push.exemplo.com/cliente')
    const agendamento = await agendar(cenario)
    await cenario.chamar('POST', `/painel/agendamentos/${agendamento.codigo}/acao`, { acao: 'RECUSAR' }, cenario.admin)
    expect(cenario.envios).toEqual([])
  })
})
