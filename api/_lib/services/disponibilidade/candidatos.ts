import type { AgendaDoDia, Faixa, RegrasDeHorario } from './tipos.ts'

/** Redondo: múltiplos da grade contados a partir da abertura do barbeiro, não do relógio (docs/explore.md, 2.3.2). */
function candidatosRedondo(agenda: AgendaDoDia, duracaoMin: number, grade: number): number[] {
  const { inicio, fim } = agenda.expediente
  const inicios: number[] = []
  for (let candidato = inicio; candidato + duracaoMin <= fim; candidato += grade) inicios.push(candidato)
  return inicios
}

/**
 * Compacto: para cada obstáculo, o início logo depois dele e o que termina colado no seguinte.
 * Os dois nascem dos mesmos bloqueios, então já respeitam intervalo, almoço, abertura e fechamento.
 */
function candidatosCompacto(bloqueios: Faixa[], duracaoMin: number): number[] {
  const colados = bloqueios.flatMap((bloqueio) => [bloqueio.fim, bloqueio.inicio - duracaoMin])
  return [...new Set(colados.filter(Number.isFinite))].sort((a, b) => a - b)
}

/** Inícios possíveis do estilo escolhido, ainda sem conferir se cabem. */
export function gerarCandidatos(agenda: AgendaDoDia, bloqueios: Faixa[], duracaoMin: number, regras: RegrasDeHorario): number[] {
  if (regras.estilo === 'COMPACTO') return candidatosCompacto(bloqueios, duracaoMin)
  return candidatosRedondo(agenda, duracaoMin, regras.grade)
}
