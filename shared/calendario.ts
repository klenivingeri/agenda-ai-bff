/**
 * Contas com datas de calendário "AAAA-MM-DD" (a data já é do fuso da barbearia). Tudo em UTC, para o fuso da máquina
 * (aparelho ou servidor) não puxar o dia para o lado. Usado pela API e pelo front.
 */

const MS_POR_DIA = 24 * 60 * 60_000

function separar(data: string): [number, number, number] {
  const [ano, mes, dia] = data.split('-').map(Number)
  if (!ano || !mes || !dia) throw new Error(`Data inválida (recebido: ${JSON.stringify(data)}). Formato esperado: "AAAA-MM-DD".`)
  return [ano, mes, dia]
}

/** `somarDias('2026-11-30', 1)` é "2026-12-01". */
export function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = separar(data)
  return new Date(Date.UTC(ano, mes - 1, dia) + dias * MS_POR_DIA).toISOString().slice(0, 10)
}

/** 0 = domingo ... 6 = sábado, como em `HorarioSemanalDto`. */
export function diaDaSemana(data: string): number {
  const [ano, mes, dia] = separar(data)
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
}

/** Dia 1 do mês de `data` andado `meses` meses (negativo volta). `primeiroDiaDoMes('2026-01-17', -1)` é "2025-12-01". */
export function primeiroDiaDoMes(data: string, meses: number = 0): string {
  const [ano, mes] = separar(data)
  return new Date(Date.UTC(ano, mes - 1 + meses, 1)).toISOString().slice(0, 10)
}

/** Quantos dias tem o mês de `data`. */
export function diasDoMes(data: string): number {
  const [ano, mes] = separar(data)
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}
