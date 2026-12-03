import type { AcaoDoAgendamento, StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'

/**
 * Máquina de status (docs/explore.md, seção 3). Devolve para onde a ação leva, ou `null` se o status atual não a permite.
 * Pedido em aprovação não se cancela: ou se aceita ou se recusa. Cancelar é só depois de aceito.
 */
export function transicao(acao: AcaoDoAgendamento, status: StatusAgendamento): StatusAgendamento | null {
  switch (acao) {
    case 'ACEITAR':
      return status === 'PENDING_APPROVAL' ? 'CONFIRMED' : null
    case 'RECUSAR':
      return status === 'PENDING_APPROVAL' ? 'CANCELLED' : null
    case 'CONCLUIR':
      return status === 'CONFIRMED' ? 'COMPLETED' : null
    case 'FALTOU':
      return status === 'CONFIRMED' ? 'NO_SHOW' : null
    case 'CANCELAR':
      return status === 'CONFIRMED' ? 'CANCELLED' : null
  }
}

/** Admin e gerente operam qualquer agendamento; o barbeiro, só os dele. */
function podeOperar(membro: MembroEquipeDoc, agendamento: AgendamentoDoc): boolean {
  if (membro.papel !== 'BARBER') return true
  return agendamento.blocos.some((bloco) => bloco.barbeiroId?.equals(membro._id))
}

const TODAS_AS_ACOES: readonly AcaoDoAgendamento[] = ['ACEITAR', 'RECUSAR', 'CONCLUIR', 'FALTOU', 'CANCELAR']

/** Ações que este membro pode fazer agora neste agendamento: status permite **e** o papel permite. */
export function acoesDisponiveis(membro: MembroEquipeDoc, agendamento: AgendamentoDoc): AcaoDoAgendamento[] {
  if (agendamento.bloqueio || !podeOperar(membro, agendamento)) return []
  return TODAS_AS_ACOES.filter((acao) => transicao(acao, agendamento.status) !== null)
}
