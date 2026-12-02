import type { AgendaDoDia } from './tipos.ts'

/** Inícios possíveis: múltiplos da grade contados a partir da abertura do barbeiro, não do relógio (docs/explore.md, 2.3.2). */
export function gerarCandidatos(agenda: AgendaDoDia, duracaoMin: number, grade: number): number[] {
  const { inicio, fim } = agenda.expediente
  const inicios: number[] = []
  for (let candidato = inicio; candidato + duracaoMin <= fim; candidato += grade) inicios.push(candidato)
  return inicios
}
