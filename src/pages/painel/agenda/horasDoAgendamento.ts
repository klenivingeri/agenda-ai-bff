import { diaDaSemana } from '../../../../shared/calendario.ts'
import type { BarbeiroPublicoDto, FuncionamentoDiaDto, GradeMinutos, IntervaloDoDiaDto } from '../../../../shared/contracts.ts'

const MIN_POR_DIA = 24 * 60
const DIA_INTEIRO: IntervaloDoDiaDto = { inicio: '00:00', fim: '23:59' }

export const emMinutos = (hora: string): number => {
  const [h = 0, m = 0] = hora.split(':').map(Number)
  return h * 60 + m
}

const comoHora = (minutos: number): string => `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`

/** Expediente do barbeiro no dia; na folga dele vale o da barbearia; com a barbearia fechada o dia todo fica aberto (a equipe pode abrir exceção). */
function expedienteDoDia(barbeiro: BarbeiroPublicoDto | undefined, funcionamento: readonly FuncionamentoDiaDto[], diaSemana: number): { expediente: IntervaloDoDiaDto; almoco: IntervaloDoDiaDto | null } {
  const doBarbeiro = barbeiro?.horarios.find((horario) => horario.diaSemana === diaSemana)
  if (doBarbeiro?.expediente) return { expediente: doBarbeiro.expediente, almoco: doBarbeiro.almoco }
  return { expediente: funcionamento.find((dia) => dia.diaSemana === diaSemana)?.expediente ?? DIA_INTEIRO, almoco: null }
}

interface EntradaDasHoras {
  barbeiro: BarbeiroPublicoDto | undefined
  funcionamento: readonly FuncionamentoDiaDto[]
  /** "AAAA-MM-DD" */
  data: string
  grade: GradeMinutos
  /** Horário já escolhido (edição): se cair fora do expediente, continua na lista em vez de sumir. */
  atual: string
}

/** Horário do select que contém `hora` (o último que começa nela ou antes); se `hora` vem antes de todos, o primeiro; sem lista, `hora` mesma. */
export function horaMaisProxima(horas: readonly string[], hora: string): string {
  return horas.findLast((opcao) => opcao <= hora) ?? horas[0] ?? hora
}

/** Horários "HH:mm" que o select oferece: do início do expediente em passos da grade, sem o almoço e sem passar do fim. */
export function horasDoDia({ barbeiro, funcionamento, data, grade, atual }: EntradaDasHoras): string[] {
  const { expediente, almoco } = expedienteDoDia(barbeiro, funcionamento, diaDaSemana(data))
  const [inicio, fim] = [emMinutos(expediente.inicio), emMinutos(expediente.fim)]
  const noAlmoco = (minuto: number) => almoco !== null && minuto >= emMinutos(almoco.inicio) && minuto < emMinutos(almoco.fim)
  const horas: string[] = []
  for (let minuto = inicio; minuto < Math.min(fim, MIN_POR_DIA); minuto += grade) if (!noAlmoco(minuto)) horas.push(comoHora(minuto))
  return atual && !horas.includes(atual) ? [...horas, atual].sort() : horas
}
