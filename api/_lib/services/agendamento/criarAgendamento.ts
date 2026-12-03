import { ObjectId } from '../../models/objectId.ts'
import { type AgendamentoDto, type PedidoAgendamentoDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, BlocoAgendamentoDoc, ClienteDoc, ConfiguracaoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import type { Ocupacao, Repositorios } from '../../repositories/contratos.ts'
import { somarDias } from '../../../../shared/calendario.ts'
import { dataLocalDe, instanteDeHoraLocal } from '../disponibilidade/tempoLocal.ts'
import { calcularDia, regrasDaConfiguracao, selecionarBarbeiros } from '../horariosLivres.ts'
import { cifrar, comTelefoneHash } from '../cifra.ts'
import { nomesDaEquipe, paraAgendamentoDto } from '../mapeadores.ts'
import { calcularReserva, type ReservaCalculada } from './calculoReserva.ts'
import { escolherBarbeiro, exigirLoginParaAgendar, statusInicial, type LoginDoCliente } from './regrasDaReserva.ts'

const MAXIMO_DE_TENTATIVAS_DO_CODIGO = 5
const MS_POR_MINUTO = 60_000

export interface DependenciasDaReserva {
  repositorios: Repositorios
  chaveDeDados: string | undefined
  agora: Date
  sortearCodigo: () => string
}

/** O que o agendamento do cliente precisa além da reserva em si: a situação do login, porque o admin pode exigi-lo. */
export interface DependenciasDoPedidoDoCliente extends DependenciasDaReserva {
  login: LoginDoCliente
}

interface ContextoDaReserva {
  configuracao: ConfiguracaoDoc
  /** Quem pode atender este pedido: todos, ou só o barbeiro escolhido. */
  candidatos: MembroEquipeDoc[]
  reserva: ReservaCalculada
}

function horarioIndisponivel(): ErroHttp {
  return new ErroHttp(409, 'HORARIO_INDISPONIVEL', 'Esse horário não está mais disponível (recebido: horário já ocupado ou fora da agenda). Escolha outro.')
}

/** Início tem de estar no futuro e dentro dos dias que o site oferece (`diasParaAgendar`); o motor só garante o resto. */
function exigirHorarioOferecivel(inicioMs: number, agora: Date, fuso: string, diasParaAgendar: number): void {
  const hoje = dataLocalDe(agora.getTime(), fuso)
  const limite = instanteDeHoraLocal(somarDias(hoje, diasParaAgendar), 0, fuso)
  if (inicioMs > agora.getTime() && inicioMs < limite) return
  throw horarioIndisponivel()
}

async function carregarContexto(tenant: string, pedido: PedidoAgendamentoDto, repositorios: Repositorios): Promise<ContextoDaReserva> {
  const [configuracao, barbeiros, servicosAtivos] = await Promise.all([
    repositorios.configuracoes.buscar(tenant),
    repositorios.equipe.listarBarbeirosAtivos(tenant),
    repositorios.catalogo.listarServicosAtivos(tenant),
  ])
  if (!configuracao) throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem configuração. Rode o script tenant:criar.`)
  const servicos = new Map(servicosAtivos.map((servico) => [servico._id.toHexString(), servico]))
  return {
    configuracao,
    candidatos: selecionarBarbeiros(barbeiros, configuracao, pedido.barbeiroId),
    reserva: calcularReserva(pedido.pessoas, servicos),
  }
}

async function exigirDentroDoLimite(tenant: string, clienteId: string, configuracao: ConfiguracaoDoc, dependencias: DependenciasDaReserva): Promise<void> {
  const ativos = await dependencias.repositorios.agenda.contarAtivosDoCliente(tenant, clienteId, dependencias.agora)
  if (ativos < configuracao.limiteAgendamentosAtivos) return
  throw new ErroHttp(409, 'LIMITE_DE_AGENDAMENTOS', `Você já tem ${ativos} agendamento(s) ativo(s) (limite: ${configuracao.limiteAgendamentosAtivos}). Conclua ou cancele um para marcar outro.`)
}

/**
 * Com `ultrapassaGrade` cada atendimento ocupa só um horário da grade; o atendimento seguido (uma pessoa depois da outra)
 * somaria as durações e invadiria os horários vizinhos. Enquanto não existe o "ao mesmo tempo", só uma pessoa por pedido.
 */
function exigirUmaPessoaSeUltrapassaGrade({ ultrapassaGrade }: ConfiguracaoDoc, pedido: PedidoAgendamentoDto): void {
  if (!ultrapassaGrade || pedido.pessoas.length <= 1) return
  throw new ErroHttp(409, 'PESSOAS_NAO_PERMITIDAS', `Esta barbearia aceita uma pessoa por agendamento (recebido: ${pedido.pessoas.length} pessoas). Agende cada pessoa separadamente.`)
}

/** Cria o cadastro simples ou atualiza nome e telefone, mantendo o que já havia (e-mail e conta Google). */
async function gravarCliente(tenant: string, clienteId: string, pedido: PedidoAgendamentoDto, dependencias: DependenciasDaReserva): Promise<ClienteDoc> {
  const existente = await dependencias.repositorios.clientes.buscarPorClienteId(tenant, clienteId)
  const cliente: ClienteDoc = {
    ...existente,
    _id: existente?._id ?? new ObjectId(),
    tenant,
    clienteId,
    nome: pedido.nome,
    telefoneCifrado: cifrar(pedido.telefone, dependencias.chaveDeDados),
    ...comTelefoneHash(pedido.telefone, dependencias.chaveDeDados),
    criadoEm: existente?.criadoEm ?? dependencias.agora,
  }
  await dependencias.repositorios.clientes.salvar(cliente)
  return cliente
}

/** Um bloco por pessoa, colados um no fim do outro (atendimento seguido), todos com o mesmo barbeiro. */
export function montarBlocos(inicioMs: number, reserva: ReservaCalculada, barbeiroId: ObjectId): BlocoAgendamentoDoc[] {
  let comeco = inicioMs
  return reserva.pessoas.map((pessoa) => {
    const fim = comeco + pessoa.duracaoMin * MS_POR_MINUTO
    const bloco = { pessoa: pessoa.pessoa, barbeiroId, inicio: new Date(comeco), fim: new Date(fim), servicos: pessoa.servicos }
    comeco = fim
    return bloco
  })
}

/** O dia do início, no fuso da barbearia: é o trecho da agenda que a decisão de agendar precisa ver. */
export function janelaDoDia(inicioMs: number, fuso: string): { data: string; de: Date; ate: Date } {
  const data = dataLocalDe(inicioMs, fuso)
  return { data, de: new Date(instanteDeHoraLocal(data, 0, fuso)), ate: new Date(instanteDeHoraLocal(somarDias(data, 1), 0, fuso)) }
}

interface DadosDoDocumento {
  tenant: string
  clienteId: string
  codigo: string
  agora: Date
}

/**
 * Decide, com as ocupações atuais, se o horário ainda cabe e quem atende. O motor é o mesmo da listagem:
 * o servidor nunca confia no horário que o navegador mostrou (pode ter sido ocupado entre a escolha e o envio).
 */
function decidirReserva(inicioMs: number, contexto: ContextoDaReserva, dados: DadosDoDocumento, ocupacoes: Ocupacao[]): AgendamentoDoc | null {
  const { configuracao, candidatos, reserva } = contexto
  const fuso = configuracao.fusoHorario
  const { data } = janelaDoDia(inicioMs, fuso)
  const dia = calcularDia(data, reserva.duracaoMin, { barbeiros: candidatos, ocupacoes, regras: regrasDaConfiguracao(configuracao), fuso, agora: dados.agora.getTime(), mostrarBarbeiros: true })
  const horario = dia.horarios.find((livre) => livre.inicio === new Date(inicioMs).toISOString())
  const barbeiroId = horario ? escolherBarbeiro(horario.barbeiroIds, ocupacoes) : null
  if (barbeiroId === null) return null
  return {
    _id: new ObjectId(),
    tenant: dados.tenant,
    codigo: dados.codigo,
    clienteId: dados.clienteId,
    status: statusInicial(configuracao.modoConfirmacao),
    blocos: montarBlocos(inicioMs, reserva, new ObjectId(barbeiroId)),
    duracaoMin: reserva.duracaoMin,
    preco: reserva.preco,
    criadoEm: dados.agora,
  }
}

async function gravarComCodigoNovo(inicioMs: number, contexto: ContextoDaReserva, base: Omit<DadosDoDocumento, 'codigo'>, dependencias: DependenciasDaReserva): Promise<AgendamentoDoc> {
  const { de, ate } = janelaDoDia(inicioMs, contexto.configuracao.fusoHorario)
  for (let tentativa = 0; tentativa < MAXIMO_DE_TENTATIVAS_DO_CODIGO; tentativa += 1) {
    // Objeto em vez de variável solta: o repositório pode chamar o callback mais de uma vez (repetição da transação), vale a última.
    const decidido: { agendamento: AgendamentoDoc | null } = { agendamento: null }
    const resultado = await dependencias.repositorios.agenda.criarSeLivre(base.tenant, { de, ate }, (ocupacoes) => {
      decidido.agendamento = decidirReserva(inicioMs, contexto, { ...base, codigo: dependencias.sortearCodigo() }, ocupacoes)
      return decidido.agendamento
    })
    if (resultado === 'OCUPADO') throw horarioIndisponivel()
    if (resultado === 'CRIADO' && decidido.agendamento) return decidido.agendamento
  }
  throw new ErroHttp(503, 'CODIGO_INDISPONIVEL', `Não foi possível gerar um código de agendamento depois de ${MAXIMO_DE_TENTATIVAS_DO_CODIGO} tentativas. Tente de novo.`)
}

/**
 * Cria o agendamento (docs/explore.md, 2.2 a 2.6). Duração, preço e barbeiro são decididos aqui, nunca no
 * navegador: o pedido só diz *o quê* e *quando*. Exemplo: `criarAgendamento(tenant, idDoNavegador, pedido, dependencias)`.
 */
export async function criarAgendamento(tenant: string, clienteId: string, pedido: PedidoAgendamentoDto, dependencias: DependenciasDoPedidoDoCliente): Promise<AgendamentoDto> {
  const contexto = await carregarContexto(tenant, pedido, dependencias.repositorios)
  exigirLoginParaAgendar(contexto.configuracao.exigeLoginParaAgendar, dependencias.login)
  exigirUmaPessoaSeUltrapassaGrade(contexto.configuracao, pedido)
  const inicioMs = new Date(pedido.inicio).getTime()
  exigirHorarioOferecivel(inicioMs, dependencias.agora, contexto.configuracao.fusoHorario, contexto.configuracao.diasParaAgendar)
  await exigirDentroDoLimite(tenant, clienteId, contexto.configuracao, dependencias)
  await gravarCliente(tenant, clienteId, pedido, dependencias)
  const base = { tenant, clienteId, agora: dependencias.agora }
  const agendamento = await gravarComCodigoNovo(inicioMs, contexto, base, dependencias)
  return paraAgendamentoDto(agendamento, nomesDaEquipe(contexto.candidatos))
}
