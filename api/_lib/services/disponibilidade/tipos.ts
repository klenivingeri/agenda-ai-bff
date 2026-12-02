import type { ModoAgenda } from '../../../../shared/contracts.ts'

/** Tudo aqui é em minutos desde a meia-noite local do dia calculado. O motor não faz I/O nem conhece datas. */

/** Faixa de `inicio` (inclusive) a `fim` (exclusive). */
export interface Faixa {
  inicio: number
  fim: number
}

export interface AgendaDoDia {
  barbeiroId: string
  expediente: Faixa
  almoco: Faixa | null
  /** Atendimentos já marcados, sem o intervalo entre atendimentos. */
  ocupados: Faixa[]
}

export interface RegrasDeHorario {
  /** Grade dos horários, em minutos. */
  grade: number
  /** Cada atendimento (o novo e os marcados) ocupa só o horário da grade em que começa, não a duração. */
  ultrapassaGrade: boolean
  intervaloMin: number
  modo: ModoAgenda
  /** Janela do modo Sequência, em horas. */
  janelaHoras: number
}

export interface HorarioCalculado {
  inicio: number
  barbeiroIds: string[]
}
