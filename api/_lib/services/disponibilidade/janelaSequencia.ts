import type { AgendaDoDia, Faixa } from './tipos.ts'

/**
 * Região em que o modo Sequência oferece inícios (docs/explore.md, 2.3.5): a janela inicial a partir da abertura
 * mais uma janela a partir do término de cada atendimento do barbeiro, em união. Contada do término (sem o intervalo).
 * O fechamento e o almoço continuam valendo porque a região só filtra os inícios que o resto do motor já aceitou.
 */
export function regiaoDaSequencia(agenda: AgendaDoDia, janelaHoras: number): Faixa[] {
  const largura = janelaHoras * 60
  const partidas = [agenda.expediente.inicio, ...agenda.ocupados.map((faixa) => faixa.fim)]
  return partidas.map((partida) => ({ inicio: partida, fim: partida + largura }))
}

export function estaNaRegiao(inicio: number, regiao: Faixa[]): boolean {
  return regiao.some((faixa) => inicio >= faixa.inicio && inicio < faixa.fim)
}
