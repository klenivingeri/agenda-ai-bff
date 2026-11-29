import { recebeAvisosDeAgendamento } from '../../../../shared/permissoes.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'

/** Quem recebe o aviso de pendências e os pushes de agendamento novo (regra em `shared/permissoes.ts`). */
export function recebeAvisos(membro: MembroEquipeDoc): boolean {
  return recebeAvisosDeAgendamento(membro.papel, membro.permissoes.recebeAvisos)
}

/** Pendência = agendamento que espera o "Aceitar" da equipe (modo de confirmação manual). `ativos` já vem filtrado. */
export function contarPendencias(ativos: readonly AgendamentoDoc[]): number {
  return ativos.filter((item) => item.status === 'PENDING_APPROVAL').length
}
