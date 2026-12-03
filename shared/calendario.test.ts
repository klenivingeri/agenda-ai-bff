import { describe, expect, it } from 'vitest'
import { diaDaSemana, diasDoMes, primeiroDiaDoMes, somarDias } from './calendario.ts'

describe('calendario', () => {
  it('soma dias atravessando mês e ano', () => {
    expect(somarDias('2026-11-30', 1)).toBe('2026-12-01')
    expect(somarDias('2026-12-31', 2)).toBe('2027-01-02')
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('descobre o dia da semana pela data (22/11/2026 é domingo)', () => {
    expect(diaDaSemana('2026-11-22')).toBe(0)
    expect(diaDaSemana('2026-11-21')).toBe(6)
    expect(diaDaSemana('2026-11-25')).toBe(3)
  })

  it('data fora do formato lança erro com o valor recebido', () => {
    expect(() => diaDaSemana('22/11/2026')).toThrow('"22/11/2026"')
    expect(() => somarDias('', 1)).toThrow('Data inválida')
  })

  it('anda meses virando o ano e cai no dia 1', () => {
    expect(primeiroDiaDoMes('2026-12-17', 1)).toBe('2027-01-01')
    expect(primeiroDiaDoMes('2026-01-17', -1)).toBe('2025-12-01')
    expect(primeiroDiaDoMes('2026-11-22')).toBe('2026-11-01')
  })

  it('conta os dias do mês, com fevereiro bissexto', () => {
    expect(diasDoMes('2026-11-22')).toBe(30)
    expect(diasDoMes('2028-02-10')).toBe(29)
  })
})
