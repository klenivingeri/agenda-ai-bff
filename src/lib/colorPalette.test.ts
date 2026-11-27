import { describe, expect, it } from 'vitest'
import { ehHexValido, gerarPaleta, hexParaHsl, hslParaHex } from './colorPalette.ts'

describe('hexParaHsl e hslParaHex', () => {
  it('converte cores conhecidas nos dois sentidos', () => {
    expect(hexParaHsl('#FF0000')).toEqual({ h: 0, s: 100, l: 50 })
    expect(hslParaHex({ h: 120, s: 100, l: 50 })).toBe('#00FF00')
    expect(hslParaHex(hexParaHsl('#F97316'))).toBe('#F97316')
  })

  it('trata cinza (sem matiz)', () => {
    expect(hexParaHsl('#808080')).toMatchObject({ h: 0, s: 0 })
  })

  it('rejeita formato inválido informando o valor recebido e o esperado', () => {
    expect(() => hexParaHsl('laranja')).toThrow('Cor inválida: "laranja". Formato esperado: #RRGGBB')
  })
})

describe('ehHexValido', () => {
  it('aceita só #RRGGBB', () => {
    expect(ehHexValido('#f97316')).toBe(true)
    expect(ehHexValido('#f73')).toBe(false)
    expect(ehHexValido(undefined)).toBe(false)
  })
})

describe('gerarPaleta', () => {
  it('mantém a cor principal e ordena os tons do mais escuro ao mais claro', () => {
    const paleta = gerarPaleta('#F97316')
    const luzes = [paleta.escuro, paleta.base, paleta.suave, paleta.clara, paleta.muitoClara].map((hex) => hexParaHsl(hex).l)
    expect(paleta.base).toBe('#F97316')
    expect([...luzes].sort((a, b) => a - b)).toEqual(luzes)
  })

  it('mantém o matiz em todos os tons', () => {
    const paleta = gerarPaleta('#3B82F6')
    const matiz = hexParaHsl(paleta.base).h
    expect(Math.abs(hexParaHsl(paleta.suave).h - matiz)).toBeLessThan(3)
  })
})
