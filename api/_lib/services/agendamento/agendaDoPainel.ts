import type { AcaoDoAgendamento, AcaoDoAgendamentoRespostaDto, AgendaDoPainelDto, AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { decifrar } from '../cifra.ts'
import { clienteVerificado } from '../cliente/verificacao.ts'
import { somarDias } from '../../../../shared/calendario.ts'
import { dataLocalDe, instanteDeHoraLocal } from '../disponibilidade/tempoLocal.ts'
import { nomesDaEquipe, paraAgendamentoPainelDto } from '../mapeadores.ts'
import { acoesDisponiveis, transicao } from './maquinaDeStatus.ts'
import { diasDasPendencias, recebeAvisos } from './pendencias.ts'

interface DependenciasDaAgenda {
  repositorios: Repositorios
  chaveDeDados: string | undefined
  agora: Date
  /** Chamado depois que a ação deixa o agendamento confirmado (para avisar o cliente). Não pode falhar a ação. */
  aoConfirmar?: (agendamento: AgendamentoDoc) => Promise<void>
}

type NomesDaEquipe = ReadonlyMap<string, string>

function dtoDoPainel(agendamento: AgendamentoDoc, cliente: ClienteDoc | undefined, membro: MembroEquipeDoc, nomes: NomesDaEquipe, chave: string | undefined): AgendamentoPainelDto {
  const telefone = cliente ? decifrar(cliente.telefoneCifrado, chave) : ''
  return paraAgendamentoPainelDto(agendamento, { nome: cliente?.nome ?? 'Cliente', telefone, verificado: clienteVerificado(cliente) }, nomes, acoesDisponiveis(membro, agendamento))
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
  const fuso = configuracao.fusoHorario
  const de = new Date(instanteDeHoraLocal(periodo.data, 0, fuso))
  const ate = new Date(instanteDeHoraLocal(somarDias(periodo.data, periodo.dias), 0, fuso))
  const [agendamentos, equipe, pendencias] = await Promise.all([
    repositorios.agenda.listarNoPeriodo(membro.tenant, de, ate),
    repositorios.equipe.listar(membro.tenant),
    pendenciasDoMembro(membro, fuso, dependencias),
  ])
  const clientes = await repositorios.clientes.listarPorClienteIds(membro.tenant, [...new Set(agendamentos.map((item) => item.clienteId))])
  const nomes = nomesDaEquipe(equipe)
  const barbeiros = configuracao.clienteEscolheBarbeiro ? barbeirosParaFiltro(equipe) : []
  const { pendentes, diasComPendencia } = pendencias
  const porId = new Map(clientes.map((cliente) => [cliente.clienteId, cliente]))
  return { hoje: dataLocalDe(agora.getTime(), fuso), fusoHorario: fuso, diasParaAgendar: configuracao.diasParaAgendar, barbeiros, agendamentos: agendamentos.map((item) => dtoDoPainel(item, porId.get(item.clienteId), membro, nomes, chaveDeDados)), pendentes, diasComPendencia, meusHorarios: membro.atende ? membro.horarios : [] }
}

/** Barbeiros ativos que atendem, no formato das abas de filtro da Agenda. */
function barbeirosParaFiltro(equipe: readonly MembroEquipeDoc[]): AgendaDoPainelDto['barbeiros'] {
  return equipe.filter((membro) => membro.ativo && membro.atende).map((barbeiro) => ({ id: barbeiro._id.toHexString(), nome: barbeiro.nome }))
}

/** Contador e dias das pendências para quem recebe avisos; `null` e nenhum dia para os outros. */
async function pendenciasDoMembro(membro: MembroEquipeDoc, fuso: string, { repositorios, agora }: DependenciasDaAgenda): Promise<Pick<AgendaDoPainelDto, 'pendentes' | 'diasComPendencia'>> {
  if (!recebeAvisos(membro)) return { pendentes: null, diasComPendencia: [] }
  const inicios = await repositorios.agenda.listarInicioDasPendencias(membro.tenant, agora)
  return { pendentes: inicios.length, diasComPendencia: diasDasPendencias(inicios, fuso) }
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
export async function executarAcaoDoPainel(membro: MembroEquipeDoc, codigo: string, acao: AcaoDoAgendamento, dependencias: DependenciasDaAgenda): Promise<AcaoDoAgendamentoRespostaDto> {
  const { repositorios, chaveDeDados, agora, aoConfirmar } = dependencias
  const agendamento = await repositorios.agenda.buscarPorCodigo(membro.tenant, codigo.toUpperCase())
  if (!agendamento) throw new ErroHttp(404, 'AGENDAMENTO_NAO_ENCONTRADO', `Agendamento ${JSON.stringify(codigo)} não encontrado.`)
  const destino = transicao(acao, agendamento.status)
  if (!destino || !acoesDisponiveis(membro, agendamento).includes(acao)) throw acaoNaoPermitida(acao, agendamento)
  if (acao === 'CONCLUIR') await garantirMesAbertoParaConcluir(agendamento, agora, repositorios)
  const trocou = await repositorios.agenda.atualizarStatus(membro.tenant, agendamento._id, [agendamento.status], destino)
  if (!trocou) throw new ErroHttp(409, 'STATUS_MUDOU', 'O agendamento mudou enquanto você agia. Atualize a agenda e tente de novo.')
  // Não se espera o envio do push: ele é um extra e a resposta não deve esperar o serviço de push externo.
  if (destino === 'CONFIRMED') void aoConfirmar?.(agendamento).catch((erro: unknown) => console.error('[push] aviso de confirmação falhou:', erro))
  // A troca foi condicional ao status lido, então o estado atual é o `destino`: não precisa reler o agendamento.
  const [equipe, clienteAtual, pendencias] = await Promise.all([
    repositorios.equipe.listar(membro.tenant),
    repositorios.clientes.buscarPorClienteId(membro.tenant, agendamento.clienteId),
    pendenciasAposAcao(membro, dependencias),
  ])
  return { agendamento: dtoDoPainel({ ...agendamento, status: destino }, clienteAtual ?? undefined, membro, nomesDaEquipe(equipe), chaveDeDados), ...pendencias }
}

/** Pendências de agora, para a Agenda atualizar o contador e as bolinhas sem recarregar. Sem configuração (sem fuso para contar os dias), nada a informar. */
async function pendenciasAposAcao(membro: MembroEquipeDoc, dependencias: DependenciasDaAgenda): Promise<Pick<AgendaDoPainelDto, 'pendentes' | 'diasComPendencia'>> {
  const configuracao = await dependencias.repositorios.configuracoes.buscar(membro.tenant)
  if (!configuracao) return { pendentes: null, diasComPendencia: [] }
  return pendenciasDoMembro(membro, configuracao.fusoHorario, dependencias)
}
