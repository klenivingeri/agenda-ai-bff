import { STATUS_QUE_OCUPAM_AGENDA, type AgendamentoDto, type StatusAgendamento } from '../../../../shared/contracts.ts'

type VarianteDoSelo = 'neutro' | 'alerta' | 'sucesso' | 'perigo'

/** Como cada status aparece para o cliente (docs/explore.md, 2.5 e 2.6). */
export const APRESENTACAO_DO_STATUS: Record<StatusAgendamento, { rotulo: string; variante: VarianteDoSelo }> = {
  PENDING_APPROVAL: { rotulo: 'Aguardando confirmação', variante: 'alerta' },
  CONFIRMED: { rotulo: 'Confirmado', variante: 'sucesso' },
  COMPLETED: { rotulo: 'Concluído', variante: 'neutro' },
  CANCELLED: { rotulo: 'Cancelado', variante: 'perigo' },
  NO_SHOW: { rotulo: 'Não compareceu', variante: 'perigo' },
}

/** Ainda segura horário na agenda: dá para cancelar e pedir confirmação. */
export const estaAtivo = (agendamento: Pick<AgendamentoDto, 'status'>): boolean => STATUS_QUE_OCUPAM_AGENDA.includes(agendamento.status)

/** Próximos: ativos que ainda não terminaram. Histórico: o resto (concluídos, cancelados, faltas e já passados). */
export function separarAgendamentos(agendamentos: readonly AgendamentoDto[], agora: Date): { proximos: AgendamentoDto[]; historico: AgendamentoDto[] } {
  const ehProximo = (agendamento: AgendamentoDto): boolean => estaAtivo(agendamento) && new Date(agendamento.fim) > agora
  const proximos = agendamentos.filter(ehProximo).sort((a, b) => a.inicio.localeCompare(b.inicio))
  return { proximos, historico: agendamentos.filter((agendamento) => !ehProximo(agendamento)) }
}
