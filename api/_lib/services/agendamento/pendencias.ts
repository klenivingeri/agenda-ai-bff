import { recebeAvisosDeAgendamento } from '../../../../shared/permissoes.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { dataLocalDe } from '../disponibilidade/tempoLocal.ts'

/** Quem recebe o aviso de pendências e os pushes de agendamento novo (regra em `shared/permissoes.ts`). */
export function recebeAvisos(membro: MembroEquipeDoc): boolean {
  return recebeAvisosDeAgendamento(membro.papel, membro.permissoes.recebeAvisos)
}

/** Pendência = agendamento que espera o "Aceitar" da equipe (modo de confirmação manual). `ativos` já vem filtrado. */
export function contarPendencias(ativos: readonly AgendamentoDoc[]): number {
  return ativos.filter((item) => item.status === 'PENDING_APPROVAL').length
}

/** Dias ("AAAA-MM-DD" no fuso da barbearia, sem repetir, em ordem) em que começa alguma pendência: dão as bolinhas das abas Semana e Mês. */
export function diasDasPendencias(ativos: readonly AgendamentoDoc[], fuso: string): string[] {
  const dias = ativos.filter((item) => item.status === 'PENDING_APPROVAL').map((item) => dataLocalDe(Math.min(...item.blocos.map((bloco) => bloco.inicio.getTime())), fuso))
  return [...new Set(dias)].sort()
}
