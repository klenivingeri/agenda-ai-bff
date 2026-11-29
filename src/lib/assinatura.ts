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

const ROTULOS_DO_PERIODO: Record<AssinaturaDto['periodo'], string> = { gratis: 'Período grátis', mensal: 'Mensal' }

export const rotuloDoPeriodo = (periodo: AssinaturaDto['periodo']): string => ROTULOS_DO_PERIODO[periodo]

/** O período grátis não cobra. */
export const periodoCobra = (periodo: AssinaturaDto['periodo']): boolean => periodo !== 'gratis'

/** Valor em centavos para o `formatarPreco`, que recebe reais. */
export const centavosParaReais = (centavos: number): number => centavos / 100

/** Data do `validaAte`/`inicio` (meia-noite UTC) sem escorregar de dia no fuso do Brasil. */
export const descreverDataDaAssinatura = (iso: string): string => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' })
