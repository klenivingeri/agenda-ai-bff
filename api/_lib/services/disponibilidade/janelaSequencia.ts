import type { Faixa } from './tipos.ts'

/**
 * Limite do modo Sequência (docs/explore.md, 2.3.5): o horário em que acabam as `janelaHoras` horas LIVRES contadas a partir
 * de `partida` (a abertura, ou "agora" hoje). Atendimentos (já com o intervalo), almoço e fora do expediente não gastam a janela:
 * a contagem pula por cima deles. Os buracos antes dos atendimentos entram primeiro, e o que sobrar vai para depois do último.
 * Sem limite (`Infinity`) quando o dia acaba antes de completar as horas.
 */
export function limiteDaSequencia(bloqueios: Faixa[], partida: number, janelaHoras: number): number {
  let restante = janelaHoras * 60
  let cursor = partida
  for (const bloqueio of [...bloqueios].sort((a, b) => a.inicio - b.inicio)) {
    if (bloqueio.fim <= cursor) continue
    const livre = Math.max(0, bloqueio.inicio - cursor)
    if (livre >= restante) return cursor + restante
    restante -= livre
    cursor = bloqueio.fim
  }
  return Infinity
}
