import { describe, expect, it } from 'vitest'
import { corDeContraste, luminancia, variaveisDaMarca } from './brand.ts'

describe('corDeContraste', () => {
  it('usa texto branco sobre cores escuras e escuro sobre cores claras', () => {
    expect(corDeContraste('#1E3A8A')).toBe('#FFFFFF')
    expect(corDeContraste('#FACC15')).toBe('#0A0A0A')
  })

  it('rejeita cor inválida', () => {
    expect(() => corDeContraste('amarelo')).toThrow('Formato esperado: #RRGGBB')
  })
})

describe('luminancia', () => {
  it('vai de 0 (preto) a 1 (branco)', () => {
    expect(luminancia('#000000')).toBe(0)
    expect(luminancia('#FFFFFF')).toBeCloseTo(1, 5)
  })
})

describe('variaveisDaMarca', () => {
  it('entrega todas as variáveis e usa a cor principal como padrão', () => {
    const variaveis = variaveisDaMarca('#F97316')
    expect(variaveis['--brand-default']).toBe('#F97316')
    expect(Object.keys(variaveis)).toEqual(
      expect.arrayContaining(['--brand-hover', '--brand-focus', '--brand-pressed', '--brand-disabled', '--brand-contrast']),
    )
  })
})
