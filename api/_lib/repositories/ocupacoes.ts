import { STATUS_QUE_OCUPAM_AGENDA } from '../../../shared/contracts.ts'
import type { AgendamentoDoc } from '../models/documentos.ts'
import type { Ocupacao } from './contratos.ts'

/** Blocos de agendamentos ativos que tocam `[de, ate)`. Compartilhado pelo repositório do PostgreSQL e pelo fake, para os dois filtrarem igual. */
export function ocupacoesDosAgendamentos(agendamentos: AgendamentoDoc[], de: Date, ate: Date): Ocupacao[] {
  return agendamentos
    .filter((agendamento) => STATUS_QUE_OCUPAM_AGENDA.includes(agendamento.status))
    .flatMap((agendamento) => agendamento.blocos)
    .filter((bloco) => bloco.inicio < ate && bloco.fim > de)
    .map((bloco) => ({ barbeiroId: bloco.barbeiroId?.toHexString() ?? null, inicio: bloco.inicio, fim: bloco.fim }))
}

/** Fim do último bloco: o agendamento "acabou" quando o último atendimento acaba. */
export function fimDoAgendamento(agendamento: AgendamentoDoc): Date {
  return agendamento.blocos.reduce((fim, bloco) => (bloco.fim > fim ? bloco.fim : fim), new Date(0))
}
