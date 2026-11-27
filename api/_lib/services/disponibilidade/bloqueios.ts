import type { AgendaDoDia, Faixa } from './tipos.ts'

/**
 * Faixas em que o serviço (só ele, sem o intervalo) não pode tocar: fora do expediente, almoço e cada atendimento
 * alargado pelo intervalo dos dois lados. Com isso o intervalo vira regra de encaixe: o próximo início só vale
 * quando `fim + intervalo` passou (docs/explore.md, 2.3.3) e o novo serviço também deixa o intervalo antes do seguinte.
 */
export function bloqueiosDoDia(agenda: AgendaDoDia, intervaloMin: number): Faixa[] {
  const { expediente, almoco, ocupados } = agenda
  const foraDoExpediente = [
    { inicio: -Infinity, fim: expediente.inicio },
    { inicio: expediente.fim, fim: Infinity },
  ]
  const atendimentos = ocupados.map((faixa) => ({ inicio: faixa.inicio - intervaloMin, fim: faixa.fim + intervaloMin }))
  return [...foraDoExpediente, ...(almoco ? [almoco] : []), ...atendimentos]
}

export function cabeSemTocar(inicio: number, duracaoMin: number, bloqueios: Faixa[]): boolean {
  const fim = inicio + duracaoMin
  return bloqueios.every((bloqueio) => fim <= bloqueio.inicio || inicio >= bloqueio.fim)
}
