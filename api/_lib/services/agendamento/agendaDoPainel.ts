import type { AcaoDoAgendamento, AgendaDoPainelDto, AgendamentoPainelDto, NotificacaoEquipe } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { decifrar } from '../cifra.ts'
import { dataLocalDe, instanteDeHoraLocal, somarDias } from '../disponibilidade/tempoLocal.ts'
import { nomesDaEquipe, paraAgendamentoPainelDto } from '../mapeadores.ts'
import { contatoDispensaConfirmacao } from '../cliente/verificacao.ts'
import { acoesDisponiveis, transicao } from './maquinaDeStatus.ts'
import { contarPendencias, recebeAvisos } from './pendencias.ts'
import { liberarHorariosSemContato } from './prazoDeLiberacao.ts'

export interface DependenciasDaAgenda {
  repositorios: Repositorios
  chaveDeDados: string | undefined
  agora: Date
  /** Chamado depois que a ação deixa o agendamento confirmado (para avisar o cliente). Não pode falhar a ação. */
  aoConfirmar?: (agendamento: AgendamentoDoc) => Promise<void>
}

type NomesDaEquipe = ReadonlyMap<string, string>

function dtoDoPainel(agendamento: AgendamentoDoc, cliente: ClienteDoc | undefined, membro: MembroEquipeDoc, nomes: NomesDaEquipe, chave: string | undefined): AgendamentoPainelDto {
  const contatoConfirmado = contatoDispensaConfirmacao(cliente)
  const telefone = cliente ? decifrar(cliente.telefoneCifrado, chave) : ''
  const acoes = acoesDisponiveis(membro, agendamento, contatoConfirmado)
  return paraAgendamentoPainelDto(agendamento, { nome: cliente?.nome ?? 'Cliente', telefone, contatoConfirmado }, nomes, acoes)
}

export interface PeriodoDaAgenda {
  /** Primeiro dia, "AAAA-MM-DD" no fuso da barbearia. */
  data: string
  dias: number
}

/**
 * Agendamentos de `dias` dias a partir de `data` (qualquer status) para a Agenda, com as ações que `membro` pode fazer
 * e o contador de pendências. Os dias são contados no fuso da barbearia, não no do aparelho.
 */
export async function listarAgendaDoPainel(membro: MembroEquipeDoc, periodo: PeriodoDaAgenda, dependencias: DependenciasDaAgenda): Promise<AgendaDoPainelDto> {
  const { repositorios, chaveDeDados, agora } = dependencias
  const configuracao = await repositorios.configuracoes.buscar(membro.tenant)
  if (!configuracao) throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(membro.tenant)} sem configuração. Rode o script tenant:criar.`)
  await liberarHorariosSemContato(membro.tenant, configuracao, agora, repositorios)
  const fuso = configuracao.fusoHorario
  const de = new Date(instanteDeHoraLocal(periodo.data, 0, fuso))
  const ate = new Date(instanteDeHoraLocal(somarDias(periodo.data, periodo.dias), 0, fuso))
  const agendamentos = await repositorios.agenda.listarNoPeriodo(membro.tenant, de, ate)
  const clientes = await repositorios.clientes.listarPorClienteIds(membro.tenant, [...new Set(agendamentos.map((item) => item.clienteId))])
  const nomes = nomesDaEquipe(await repositorios.equipe.listar(membro.tenant))
  const barbeiros = configuracao.clienteEscolheBarbeiro ? await barbeirosParaFiltro(membro.tenant, repositorios) : []
  const pendentes = await contarPendenciasDoMembro(membro, configuracao.notificacoes, dependencias)
  const porId = new Map(clientes.map((cliente) => [cliente.clienteId, cliente]))
  return { hoje: dataLocalDe(agora.getTime(), fuso), fusoHorario: fuso, diasParaAgendar: configuracao.diasParaAgendar, barbeiros, agendamentos: agendamentos.map((item) => dtoDoPainel(item, porId.get(item.clienteId), membro, nomes, chaveDeDados)), pendentes }
}

/** Barbeiros ativos que atendem, no formato das abas de filtro da Agenda. */
async function barbeirosParaFiltro(tenant: string, repositorios: Repositorios): Promise<AgendaDoPainelDto['barbeiros']> {
  const barbeiros = await repositorios.equipe.listarBarbeirosAtivos(tenant)
  return barbeiros.map((barbeiro) => ({ id: barbeiro._id.toHexString(), nome: barbeiro.nome }))
}

/** Contador de pendências para quem recebe avisos; `null` para os outros. */
async function contarPendenciasDoMembro(membro: MembroEquipeDoc, notificacao: NotificacaoEquipe, { repositorios, agora }: DependenciasDaAgenda): Promise<number | null> {
  if (!recebeAvisos(membro)) return null
  const ativos = await repositorios.agenda.listarAtivosAPartirDe(membro.tenant, agora)
  const clientes = await repositorios.clientes.listarPorClienteIds(membro.tenant, [...new Set(ativos.map((item) => item.clienteId))])
  return contarPendencias(ativos, clientes, notificacao)
}

/** Marca o contato do cliente como confirmado (por quem e quando) e libera os outros agendamentos dele que esperavam só isso. */
async function confirmarContatoDoCliente(membro: MembroEquipeDoc, clienteId: string, agora: Date, repositorios: Repositorios): Promise<void> {
  const cliente = await repositorios.clientes.buscarPorClienteId(membro.tenant, clienteId)
  if (cliente) await repositorios.clientes.salvar({ ...cliente, contatoConfirmadoEm: agora, contatoConfirmadoPor: membro._id })
  const doCliente = await repositorios.agenda.listarDoCliente(membro.tenant, clienteId)
  const esperando = doCliente.filter((item) => item.status === 'AWAITING_CONTACT')
  await Promise.all(esperando.map((item) => repositorios.agenda.atualizarStatus(membro.tenant, item._id, ['AWAITING_CONTACT'], 'CONFIRMED')))
}

/**
 * Concluir muda as estatísticas, e o resumo de um mês encerrado é gravado uma vez e não se reescreve. Por isso um
 * agendamento de mês anterior ao de hoje (no fuso da barbearia) já não pode ser concluído. Faltou e cancelar não contam nas estatísticas.
 */
async function garantirMesAbertoParaConcluir(agendamento: AgendamentoDoc, agora: Date, repositorios: Repositorios): Promise<void> {
  const configuracao = await repositorios.configuracoes.buscar(agendamento.tenant)
  const primeiroInicio = Math.min(...agendamento.blocos.map((bloco) => bloco.inicio.getTime()))
  if (!configuracao || !Number.isFinite(primeiroInicio)) return
  const mesDoAtendimento = dataLocalDe(primeiroInicio, configuracao.fusoHorario).slice(0, 7)
  if (mesDoAtendimento < dataLocalDe(agora.getTime(), configuracao.fusoHorario).slice(0, 7)) {
    throw new ErroHttp(409, 'MES_ENCERRADO', `O agendamento ${agendamento.codigo} é de um mês já encerrado e não pode mais ser concluído.`)
  }
}

function acaoNaoPermitida(acao: AcaoDoAgendamento, agendamento: AgendamentoDoc): ErroHttp {
  return new ErroHttp(409, 'ACAO_NAO_PERMITIDA', `Ação ${acao} não vale para o agendamento ${agendamento.codigo} (status recebido: ${agendamento.status}) ou não é permitida ao seu perfil.`)
}

/**
 * Aplica uma ação da equipe. Só passa se `acoesDisponiveis` a lista para este membro (status **e** papel); a troca
 * de status é condicional ao status lido, então duas pessoas agindo ao mesmo tempo não se atropelam.
 */
export async function executarAcaoDoPainel(membro: MembroEquipeDoc, codigo: string, acao: AcaoDoAgendamento, dependencias: DependenciasDaAgenda): Promise<AgendamentoPainelDto> {
  const { repositorios, chaveDeDados, agora, aoConfirmar } = dependencias
  const agendamento = await repositorios.agenda.buscarPorCodigo(membro.tenant, codigo.toUpperCase())
  if (!agendamento) throw new ErroHttp(404, 'AGENDAMENTO_NAO_ENCONTRADO', `Agendamento ${JSON.stringify(codigo)} não encontrado.`)
  const cliente = await repositorios.clientes.buscarPorClienteId(membro.tenant, agendamento.clienteId)
  const contatoConfirmado = contatoDispensaConfirmacao(cliente)
  const destino = transicao(acao, agendamento.status, contatoConfirmado)
  if (!destino || !acoesDisponiveis(membro, agendamento, contatoConfirmado).includes(acao)) throw acaoNaoPermitida(acao, agendamento)
  if (acao === 'CONCLUIR') await garantirMesAbertoParaConcluir(agendamento, agora, repositorios)
  const trocou = await repositorios.agenda.atualizarStatus(membro.tenant, agendamento._id, [agendamento.status], destino.para)
  if (!trocou) throw new ErroHttp(409, 'STATUS_MUDOU', 'O agendamento mudou enquanto você agia. Atualize a agenda e tente de novo.')
  if (destino.confirmaContato) await confirmarContatoDoCliente(membro, agendamento.clienteId, agora, repositorios)
  if (destino.para === 'CONFIRMED') await aoConfirmar?.(agendamento)
  const [atualizado, equipe] = await Promise.all([repositorios.agenda.buscarPorCodigo(membro.tenant, agendamento.codigo), repositorios.equipe.listar(membro.tenant)])
  const clienteAtual = await repositorios.clientes.buscarPorClienteId(membro.tenant, agendamento.clienteId)
  return dtoDoPainel(atualizado ?? agendamento, clienteAtual ?? undefined, membro, nomesDaEquipe(equipe), chaveDeDados)
}
