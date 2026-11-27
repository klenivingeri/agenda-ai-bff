import { describe, expect, it } from 'vitest'
import { formatarDuracao, formatarPreco, lerNumeroDigitado, numeroParaCampo } from './formatacao.ts'

describe('formatacao', () => {
  it('formata preço em reais', () => {
    expect(formatarPreco(40).replace(/\s/g, ' ')).toBe('R$ 40,00')
    expect(formatarPreco(1234.5).replace(/\s/g, ' ')).toBe('R$ 1.234,50')
  })

  it('formata duração em horas e minutos', () => {
    expect([formatarDuracao(5), formatarDuracao(60), formatarDuracao(90)]).toEqual(['5 min', '1 h', '1 h 30 min'])
  })

  it('lê número com vírgula e sinal, e recusa texto vazio ou inválido com o valor na mensagem', () => {
    expect(lerNumeroDigitado(' 40,5 ', 'Preço')).toBe(40.5)
    expect(lerNumeroDigitado('-10', 'Minutos')).toBe(-10)
    expect(() => lerNumeroDigitado('', 'Preço')).toThrow(/Preço.*""/)
    expect(() => lerNumeroDigitado('abc', 'Preço')).toThrow(/"abc"/)
  })

  it('converte número para o campo e de volta sem perder valor', () => {
    expect(numeroParaCampo(40.5)).toBe('40,5')
    expect(lerNumeroDigitado(numeroParaCampo(40.5), 'x')).toBe(40.5)
  })
})
