import { ACOES_DO_AGENDAMENTO, DIAS_MAXIMOS_DA_AGENDA } from '../../../shared/contracts.ts'
import { lerCorpoJson } from '../http/corpo.ts'
import type { AgendamentoDoc } from '../models/documentos.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { executarAcaoDoPainel, listarAgendaDoPainel, type PeriodoDaAgenda } from '../services/agendamento/agendaDoPainel.ts'
import { sortearCodigo } from '../services/agendamento/codigoCurto.ts'
import { bloquearHorario, desbloquearHorario } from '../services/agendamento/bloqueioDeHorario.ts'
import { criarAgendamentosDaEquipe } from '../services/agendamento/criarAgendamentosDaEquipe.ts'
import { editarAgendamentoDaEquipe } from '../services/agendamento/editarAgendamentoDaEquipe.ts'
import { lerBloqueio, lerEdicaoDaEquipe, lerPedidoDaEquipe } from '../services/agendamento/validacaoPedidoDaEquipe.ts'
import { exigirPapelQueAgenda } from '../services/autenticacao.ts'
import { avisarClienteDaConfirmacao } from '../services/push/avisos.ts'
import { lerEnumerado, lerNumero, lerTextoNoFormato } from '../services/leituraDeCampos.ts'
import { autorizarPagina } from './autorizacao.ts'

const SO_DIGITOS = /^\d+$/

function lerPeriodo(parametros: URLSearchParams): PeriodoDaAgenda {
  const data = lerTextoNoFormato(parametros.get('data'), 'data', /^\d{4}-\d{2}-\d{2}$/, 'data "AAAA-MM-DD" no fuso da barbearia')
  const texto = parametros.get('dias')
  const dias = lerNumero(texto !== null && SO_DIGITOS.test(texto) ? Number(texto) : texto, 'dias', { minimo: 1, maximo: DIAS_MAXIMOS_DA_AGENDA, inteiro: true })
  return { data, dias }
}

/** GET /painel/agenda?data=AAAA-MM-DD&dias=7: agendamentos do período, com as ações permitidas ao usuário logado. */
export const consultarAgendaDoPainel: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  const periodo = lerPeriodo(new URL(contexto.requisicao.url).searchParams)
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date() }
  return respostaJson(await listarAgendaDoPainel(membro, periodo, dependencias))
}

/** POST /painel/agendamentos { agendamentos }: a equipe (admin e gerente) agenda pessoas em qualquer dia e horário, já confirmadas. */
export const agendarPelaEquipe: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  exigirPapelQueAgenda(membro)
  const pedido = lerPedidoDaEquipe(await lerCorpoJson(contexto.requisicao))
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date(), sortearCodigo }
  return respostaJson(await criarAgendamentosDaEquipe(membro, pedido, dependencias), 201)
}

/** PUT /painel/agendamentos/:codigo { data, hora, barbeiroId, itens }: a equipe (admin e gerente) muda dia, horário, barbeiro e serviços. */
export const editarAgendamentoPelaEquipe: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  exigirPapelQueAgenda(membro)
  const pedido = lerEdicaoDaEquipe(await lerCorpoJson(contexto.requisicao))
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date(), sortearCodigo }
  const codigo = contexto.parametros.codigo ?? ''
  await editarAgendamentoDaEquipe(membro, codigo, pedido, dependencias)
  return respostaJson({ codigo })
}

/** POST /painel/bloqueios { data, hora, barbeiroId? }: bloqueia a hora cheia de um barbeiro (emergência). Barbeiro bloqueia só a própria agenda. */
export const bloquearHoraDoBarbeiro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  const pedido = lerBloqueio(await lerCorpoJson(contexto.requisicao))
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date(), sortearCodigo }
  return respostaJson(await bloquearHorario(membro, pedido, dependencias), 201)
}

/** DELETE /painel/bloqueios/:codigo: desfaz o bloqueio. */
export const desbloquearHoraDoBarbeiro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date(), sortearCodigo }
  const codigo = contexto.parametros.codigo ?? ''
  await desbloquearHorario(membro, codigo, dependencias)
  return respostaJson({ codigo })
}

/** POST /painel/agendamentos/:codigo/acao { acao }: aceitar, recusar, concluir, faltou ou cancelar. */
export const agirNoAgendamento: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'agenda')
  const corpo = await lerCorpoJson(contexto.requisicao)
  const acao = lerEnumerado(corpo.acao, 'acao', ACOES_DO_AGENDAMENTO)
  const push = { repositorios, ambiente: contexto.ambiente, transporte: contexto.transportarPush }
  const dependencias = { repositorios, chaveDeDados: contexto.ambiente.dataEncryptionKey, agora: new Date(), aoConfirmar: (agendamento: AgendamentoDoc) => avisarClienteDaConfirmacao(agendamento, push) }
  return respostaJson(await executarAcaoDoPainel(membro, contexto.parametros.codigo ?? '', acao, dependencias))
}
