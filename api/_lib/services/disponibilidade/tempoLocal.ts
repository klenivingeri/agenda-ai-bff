/**
 * Tempo no fuso da barbearia, só com `Intl` (sem biblioteca de datas). Datas de calendário são "AAAA-MM-DD";
 * horários do dia são minutos desde a meia-noite local. Instantes são milissegundos UTC.
 */

const MS_POR_DIA = 24 * 60 * 60_000
const formatadores = new Map<string, Intl.DateTimeFormat>()

function formatadorDoFuso(fuso: string): Intl.DateTimeFormat {
  const existente = formatadores.get(fuso)
  if (existente) return existente
  const criado = new Intl.DateTimeFormat('en-CA', {
    timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  formatadores.set(fuso, criado)
  return criado
}

function partesLocais(instante: number, fuso: string): Record<string, number> {
  const partes = formatadorDoFuso(fuso).formatToParts(instante)
  return Object.fromEntries(partes.filter((parte) => parte.type !== 'literal').map((parte) => [parte.type, Number(parte.value)]))
}

/** Quanto o relógio local está à frente do UTC naquele instante, em ms (negativo no Brasil). */
function deslocamentoDoFuso(instante: number, fuso: string): number {
  const p = partesLocais(instante, fuso)
  const localComoUtc = Date.UTC(p.year ?? 0, (p.month ?? 1) - 1, p.day ?? 1, p.hour ?? 0, p.minute ?? 0, p.second ?? 0)
  return localComoUtc - Math.floor(instante / 1000) * 1000
}

/** Data de calendário do instante no fuso. */
export function dataLocalDe(instante: number, fuso: string): string {
  const p = partesLocais(instante, fuso)
  return `${String(p.year).padStart(4, '0')}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`
}

/** Minutos desde a meia-noite local do instante. */
export function minutosLocaisDe(instante: number, fuso: string): number {
  const p = partesLocais(instante, fuso)
  return (p.hour ?? 0) * 60 + (p.minute ?? 0)
}

function separarData(data: string): [number, number, number] {
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  return [ano, mes, dia]
}

/** Instante UTC em que o relógio da barbearia marca `minutos` na `data`. Dois passos acertam a virada de horário de verão. */
export function instanteDeHoraLocal(data: string, minutos: number, fuso: string): number {
  const [ano, mes, dia] = separarData(data)
  const nominal = Date.UTC(ano, mes - 1, dia, 0, minutos)
  const aproximado = nominal - deslocamentoDoFuso(nominal, fuso)
  return nominal - deslocamentoDoFuso(aproximado, fuso)
}

/** `somarDias('2026-11-30', 1)` é `'2026-12-01'`. */
export function somarDias(data: string, dias: number): string {
  const [ano, mes, dia] = separarData(data)
  return new Date(Date.UTC(ano, mes - 1, dia) + dias * MS_POR_DIA).toISOString().slice(0, 10)
}

/** 0 = domingo ... 6 = sábado, como em `HorarioSemanalDto`. */
export function diaDaSemana(data: string): number {
  const [ano, mes, dia] = separarData(data)
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
}

/** "HH:mm" -> minutos desde a meia-noite. */
export function horaEmMinutos(hora: string): number {
  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3))
}

/** Minutos desde a meia-noite -> "HH:mm". */
export function minutosEmHora(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}
