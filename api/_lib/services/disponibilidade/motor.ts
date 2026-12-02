import { bloqueiosDoDia, cabeSemTocar } from './bloqueios.ts'
import { gerarCandidatos } from './candidatos.ts'
import { limiteDaSequencia } from './janelaSequencia.ts'
import type { AgendaDoDia, HorarioCalculado, RegrasDeHorario } from './tipos.ts'

/** Com `ultrapassaGrade`, o atendimento marcado ocupa só o horário da grade em que começa, não a duração. */
function agendaPelaGrade(agenda: AgendaDoDia, regras: RegrasDeHorario): AgendaDoDia {
  if (!regras.ultrapassaGrade) return agenda
  return { ...agenda, ocupados: agenda.ocupados.map((faixa) => ({ inicio: faixa.inicio, fim: faixa.inicio + regras.grade })) }
}

/**
 * Inícios livres de um barbeiro em um dia, para um serviço de `duracaoMin` (docs/explore.md, 2.3.1).
 * Passos: a grade gera os candidatos, o encaixe descarta, e o modo Sequência filtra por último.
 * Com `ultrapassaGrade`, o serviço novo também conta só o seu horário da grade: a duração não toca o seguinte,
 * e o intervalo entre atendimentos não se aplica (vale 0).
 *
 * @example
 * // Grade de 15 min, intervalo 0, atendimento de 9:00 às 9:50: o próximo início é 10:00 (600).
 */
export function calcularInicios(agendaDoDia: AgendaDoDia, duracaoMin: number, regras: RegrasDeHorario, aPartirDe = -Infinity): number[] {
  const agenda = agendaPelaGrade(agendaDoDia, regras)
  const duracao = regras.ultrapassaGrade ? regras.grade : duracaoMin
  const intervalo = regras.ultrapassaGrade ? 0 : regras.intervaloMin
  const bloqueios = bloqueiosDoDia(agenda, intervalo)
  const limite = regras.modo === 'SEQUENTIAL' ? limiteDaSequencia(bloqueios, Math.max(agenda.expediente.inicio, aPartirDe), regras.janelaHoras) : Infinity
  return gerarCandidatos(agenda, duracao, regras.grade).filter(
    (inicio) =>
      cabeSemTocar(inicio, duracao, bloqueios) &&
      inicio < limite,
  )
}

/**
 * Sem barbeiro definido, o horário aparece se algum barbeiro o tem; `aPartirDe` corta o que já passou (hoje).
 * A capacidade simultânea sai da soma dos barbeiros em expediente.
 */
export function calcularHorariosDoDia(agendas: AgendaDoDia[], duracaoMin: number, regras: RegrasDeHorario, aPartirDe: number): HorarioCalculado[] {
  const porInicio = new Map<number, string[]>()
  const livres = agendas.flatMap((agenda) => calcularInicios(agenda, duracaoMin, regras, aPartirDe).map((inicio) => ({ inicio, barbeiroId: agenda.barbeiroId })))
  for (const { inicio, barbeiroId } of livres.filter((livre) => livre.inicio > aPartirDe)) {
    porInicio.set(inicio, [...(porInicio.get(inicio) ?? []), barbeiroId])
  }
  return [...porInicio].sort(([a], [b]) => a - b).map(([inicio, barbeiroIds]) => ({ inicio, barbeiroIds }))
}
