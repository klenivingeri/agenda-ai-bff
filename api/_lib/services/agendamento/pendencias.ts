import type { NotificacaoEquipe } from '../../../../shared/contracts.ts'
import { recebeAvisosDeAgendamento } from '../../../../shared/permissoes.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { contatoDispensaConfirmacao } from '../cliente/verificacao.ts'

/** Quem recebe o aviso de pendências e os pushes de agendamento novo (regra em `shared/permissoes.ts`). */
export function recebeAvisos(membro: MembroEquipeDoc): boolean {
  return recebeAvisosDeAgendamento(membro.papel, membro.permissoes.recebeAvisos)
}

/**
 * Pendência = agendamento ativo cujo cliente ainda tem o contato por confirmar: sem conta Google e sem a confirmação da barbearia pelo WhatsApp.
 * Com a notificação em "TODOS", também contam os que esperam aprovação ou contato por status (modo manual, por exemplo).
 * `ativos` já vem filtrado: só agendamentos que ainda ocupam a agenda.
 */
export function contarPendencias(ativos: readonly AgendamentoDoc[], clientes: readonly ClienteDoc[], notificacao: NotificacaoEquipe): number {
  const confirmados = new Set(clientes.filter((cliente) => contatoDispensaConfirmacao(cliente)).map((cliente) => cliente.clienteId))
  const esperaAlguem = (item: AgendamentoDoc): boolean => item.status === 'AWAITING_CONTACT' || item.status === 'PENDING_APPROVAL'
  return ativos.filter((item) => !confirmados.has(item.clienteId) || (notificacao === 'TODOS' && esperaAlguem(item))).length
}

/**
 * A equipe é avisada de um agendamento novo conforme a configuração: em "TODOS" sempre; em "PRECISA_CONFIRMAR_CONTATO" só quando
 * o cliente ainda não teve o contato confirmado (é a mesma regra que faz o agendamento contar como pendência).
 */
export function deveAvisarEquipe(notificacao: NotificacaoEquipe, contatoConfirmado: boolean): boolean {
  return notificacao === 'TODOS' || !contatoConfirmado
}
