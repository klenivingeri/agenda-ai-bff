import { MESES_POR_PERIODO } from '../../shared/assinatura.ts'
import type { AssinaturaDto } from '../../shared/contracts.ts'

const DIA_MS = 24 * 60 * 60 * 1000

export interface SituacaoDaAssinatura {
  vencida: boolean
  /** Dias até o fim (o último dia conta); `0` no próprio dia e negativo depois de vencida. */
  diasRestantes: number
}

/** `validaAte` é meia-noite UTC do último dia pago: a assinatura vale até o fim desse dia. `situacaoDaAssinatura('2026-12-01T00:00:00.000Z', new Date('2026-12-01T15:00:00Z'))` é `{ vencida: false, diasRestantes: 0 }`. */
export function situacaoDaAssinatura(validaAte: string, agora: Date): SituacaoDaAssinatura {
  const diasRestantes = Math.floor((new Date(validaAte).getTime() + DIA_MS - agora.getTime()) / DIA_MS)
  return { vencida: diasRestantes < 0, diasRestantes }
}

const ROTULOS_DO_PERIODO: Record<AssinaturaDto['periodo'], string> = { gratis: 'Período grátis', mensal: 'Mensal', trimestral: 'Trimestral', semestral: 'Semestral', anual: 'Anual' }

export const rotuloDoPeriodo = (periodo: AssinaturaDto['periodo']): string => ROTULOS_DO_PERIODO[periodo]

/** O grátis não cobra; os outros cobrem `MESES_POR_PERIODO` meses. */
export const periodoCobra = (periodo: AssinaturaDto['periodo']): boolean => MESES_POR_PERIODO[periodo] > 0

/** Valor em centavos para o `formatarPreco`, que recebe reais. */
export const centavosParaReais = (centavos: number): number => centavos / 100

/** A fatura vira no dia seguinte ao último dia pago: `descreverVirada('2026-12-01T00:00:00.000Z')` é `'02/12/2026'`. É quando um downgrade passa a valer. */
export const descreverViradaDaFatura = (validaAte: string): string => descreverDataDaAssinatura(new Date(new Date(validaAte).getTime() + DIA_MS).toISOString())

/** Data do `validaAte`/`inicio` (meia-noite UTC) sem escorregar de dia no fuso do Brasil. */
export const descreverDataDaAssinatura = (iso: string): string => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
