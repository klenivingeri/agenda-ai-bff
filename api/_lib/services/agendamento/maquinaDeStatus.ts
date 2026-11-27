import type { AcaoDoAgendamento, StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'

export interface Transicao {
  para: StatusAgendamento
  /** A ação também confirma o contato do cliente (docs/explore.md, 2.5, passo 2). */
  confirmaContato: boolean
}

/**
 * Máquina de status (docs/explore.md, seção 3). Devolve para onde a ação leva, ou `null` se o status atual não a permite.
 * "Aceitar" num cliente sem contato confirmado confirma o contato no mesmo passo.
 */
export function transicao(acao: AcaoDoAgendamento, status: StatusAgendamento, contatoConfirmado: boolean): Transicao | null {
  switch (acao) {
    case 'CONFIRMAR_CONTATO':
      return status === 'AWAITING_CONTACT' ? { para: 'CONFIRMED', confirmaContato: true } : null
    case 'ACEITAR':
      return status === 'PENDING_APPROVAL' ? { para: 'CONFIRMED', confirmaContato: !contatoConfirmado } : null
    case 'RECUSAR':
      return status === 'PENDING_APPROVAL' ? { para: 'CANCELLED', confirmaContato: false } : null
    case 'CONCLUIR':
      return status === 'CONFIRMED' ? { para: 'COMPLETED', confirmaContato: false } : null
    case 'FALTOU':
      return status === 'CONFIRMED' ? { para: 'NO_SHOW', confirmaContato: false } : null
    case 'CANCELAR':
      // Pedido em aprovação não se cancela: ou se aceita ou se recusa. Cancelar é só depois de aceito (ou enquanto espera o contato).
      return status === 'AWAITING_CONTACT' || status === 'CONFIRMED' ? { para: 'CANCELLED', confirmaContato: false } : null
  }
}

/** Confirmar contato exige ver o WhatsApp da barbearia: admin e gerente por cargo, barbeiro só com a permissão (docs/explore.md, 2.6). */
export function podeConfirmarContato(membro: MembroEquipeDoc): boolean {
  return membro.papel !== 'BARBER' || membro.permissoes.confirmaContato
}

/** Admin e gerente operam qualquer agendamento; o barbeiro, só os dele. */
function podeOperar(membro: MembroEquipeDoc, agendamento: AgendamentoDoc): boolean {
  if (membro.papel !== 'BARBER') return true
  return agendamento.blocos.some((bloco) => bloco.barbeiroId?.equals(membro._id))
}

const TODAS_AS_ACOES: readonly AcaoDoAgendamento[] = ['CONFIRMAR_CONTATO', 'ACEITAR', 'RECUSAR', 'CONCLUIR', 'FALTOU', 'CANCELAR']

/** Ações que este membro pode fazer agora neste agendamento: status permite **e** o papel permite. */
export function acoesDisponiveis(membro: MembroEquipeDoc, agendamento: AgendamentoDoc, contatoConfirmado: boolean): AcaoDoAgendamento[] {
  if (!podeOperar(membro, agendamento)) return []
  return TODAS_AS_ACOES.filter((acao) => {
    const destino = transicao(acao, agendamento.status, contatoConfirmado)
    return destino !== null && (!destino.confirmaContato || podeConfirmarContato(membro))
  })
}
