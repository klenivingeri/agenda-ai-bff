import { describe, expect, it } from 'vitest'
import { FORMATO_DO_CODIGO, sortearCodigo } from './codigoCurto.ts'

describe('sortearCodigo', () => {
  it('gera 6 caracteres sem as letras e números que se confundem', () => {
    for (let vez = 0; vez < 200; vez += 1) {
      const codigo = sortearCodigo()
      expect(codigo).toMatch(FORMATO_DO_CODIGO)
      expect(codigo).not.toMatch(/[ILO01]/)
    }
  })

  it('recusa códigos fora do formato', () => {
    expect(FORMATO_DO_CODIGO.test('ABC12')).toBe(false)
    expect(FORMATO_DO_CODIGO.test('abcdef')).toBe(false)
    expect(FORMATO_DO_CODIGO.test('ABCDE0')).toBe(false)
  })
})
