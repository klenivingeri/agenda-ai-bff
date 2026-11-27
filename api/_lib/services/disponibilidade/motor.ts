import { bloqueiosDoDia, cabeSemTocar } from './bloqueios.ts'
import { gerarCandidatos } from './candidatos.ts'
import { estaNaRegiao, regiaoDaSequencia } from './janelaSequencia.ts'
import type { AgendaDoDia, HorarioCalculado, RegrasDeHorario } from './tipos.ts'

/**
 * Inícios livres de um barbeiro em um dia, para um serviço de `duracaoMin` (docs/explore.md, 2.3.1).
 * Passos: o estilo gera os candidatos, o encaixe descarta, e o modo Sequência filtra por último.
 *
 * @example
 * // Redondo de 15 min, intervalo 0, atendimento de 9:00 às 9:50: o próximo início é 10:00 (600).
 */
export function calcularInicios(agenda: AgendaDoDia, duracaoMin: number, regras: RegrasDeHorario): number[] {
  const bloqueios = bloqueiosDoDia(agenda, regras.intervaloMin)
  const regiao = regras.modo === 'SEQUENTIAL' ? regiaoDaSequencia(agenda, regras.janelaHoras) : null
  return gerarCandidatos(agenda, bloqueios, duracaoMin, regras).filter(
    (inicio) =>
      cabeSemTocar(inicio, duracaoMin, bloqueios) &&
      (regiao === null || estaNaRegiao(inicio, regiao)),
  )
}

/**
 * Sem barbeiro definido, o horário aparece se algum barbeiro o tem; `aPartirDe` corta o que já passou (hoje).
 * A capacidade simultânea sai da soma dos barbeiros em expediente.
 */
export function calcularHorariosDoDia(agendas: AgendaDoDia[], duracaoMin: number, regras: RegrasDeHorario, aPartirDe: number): HorarioCalculado[] {
  const porInicio = new Map<number, string[]>()
  const livres = agendas.flatMap((agenda) => calcularInicios(agenda, duracaoMin, regras).map((inicio) => ({ inicio, barbeiroId: agenda.barbeiroId })))
  for (const { inicio, barbeiroId } of livres.filter((livre) => livre.inicio > aPartirDe)) {
    porInicio.set(inicio, [...(porInicio.get(inicio) ?? []), barbeiroId])
  }
  return [...porInicio].sort(([a], [b]) => a - b).map(([inicio, barbeiroIds]) => ({ inicio, barbeiroIds }))
}
