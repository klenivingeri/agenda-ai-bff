import type { NotificacaoEquipe } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc } from '../../models/documentos.ts'

/** Quem recebe o aviso de pendências: admin e gerente por cargo; o barbeiro só com a permissão `recebeAvisos` (docs/explore.md, 2.6). */
export function recebeAvisos(membro: MembroEquipeDoc): boolean {
  return membro.papel !== 'BARBER' || membro.permissoes.recebeAvisos
}

/**
 * Pendência = agendamento ativo cujo cliente (o ID salvo no navegador) ainda não teve o contato confirmado.
 * Com a notificação em "TODOS", também contam os que esperam aprovação ou contato por status (modo manual, por exemplo).
 * `ativos` já vem filtrado: só agendamentos que ainda ocupam a agenda.
 */
export function contarPendencias(ativos: readonly AgendamentoDoc[], clientes: readonly ClienteDoc[], notificacao: NotificacaoEquipe): number {
  const confirmados = new Set(clientes.filter((cliente) => cliente.contatoConfirmadoEm !== null).map((cliente) => cliente.clienteId))
  const esperaAlguem = (item: AgendamentoDoc): boolean => item.status === 'AWAITING_CONTACT' || item.status === 'PENDING_APPROVAL'
  return ativos.filter((item) => !confirmados.has(item.clienteId) || (notificacao === 'TODOS' && esperaAlguem(item))).length
}
