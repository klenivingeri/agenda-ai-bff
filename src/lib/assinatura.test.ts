import { describe, expect, it } from 'vitest'
import { centavosParaReais, descreverDataDaAssinatura, descreverViradaDaFatura, periodoCobra, situacaoDaAssinatura } from './assinatura.ts'

describe('assinatura', () => {
  const validaAte = '2026-12-01T00:00:00.000Z'

  it('vale até o fim do último dia pago', () => {
    expect(situacaoDaAssinatura(validaAte, new Date('2026-12-01T23:00:00Z'))).toEqual({ vencida: false, diasRestantes: 0 })
    expect(situacaoDaAssinatura(validaAte, new Date('2026-11-27T12:00:00Z'))).toEqual({ vencida: false, diasRestantes: 4 })
  })

  it('vence no dia seguinte', () => {
    expect(situacaoDaAssinatura(validaAte, new Date('2026-12-02T00:00:01Z'))).toEqual({ vencida: true, diasRestantes: -1 })
  })

  it('mostra a data sem escorregar de dia e converte centavos', () => {
    expect(descreverDataDaAssinatura(validaAte)).toBe('01/12/2026')
    expect(descreverViradaDaFatura(validaAte)).toBe('02/12/2026')
    expect(centavosParaReais(1790)).toBe(17.9)
    expect([periodoCobra('gratis'), periodoCobra('mensal')]).toEqual([false, true])
  })
})
