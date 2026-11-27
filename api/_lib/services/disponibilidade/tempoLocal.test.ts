import { describe, expect, it } from 'vitest'
import { dataLocalDe, diaDaSemana, horaEmMinutos, instanteDeHoraLocal, minutosEmHora, minutosLocaisDe, somarDias } from './tempoLocal.ts'

const SAO_PAULO = 'America/Sao_Paulo'
const NOVA_YORK = 'America/New_York'

describe('tempoLocal', () => {
  it('troca o dia pelo fuso: 01:30 UTC ainda é o dia anterior em São Paulo', () => {
    const instante = Date.parse('2026-11-22T01:30:00Z')
    expect(dataLocalDe(instante, SAO_PAULO)).toBe('2026-11-21')
    expect(minutosLocaisDe(instante, SAO_PAULO)).toBe(22 * 60 + 30)
  })

  it('converte hora local em instante UTC e volta', () => {
    const instante = instanteDeHoraLocal('2026-11-21', 9 * 60, SAO_PAULO)
    expect(new Date(instante).toISOString()).toBe('2026-11-21T12:00:00.000Z')
    expect(minutosLocaisDe(instante, SAO_PAULO)).toBe(540)
  })

  it('acerta a virada do horário de verão (Nova York, 8 de março de 2026)', () => {
    expect(new Date(instanteDeHoraLocal('2026-03-07', 540, NOVA_YORK)).toISOString()).toBe('2026-03-07T14:00:00.000Z')
    expect(new Date(instanteDeHoraLocal('2026-03-08', 540, NOVA_YORK)).toISOString()).toBe('2026-03-08T13:00:00.000Z')
  })

  it('soma dias atravessando mês e ano', () => {
    expect(somarDias('2026-11-30', 1)).toBe('2026-12-01')
    expect(somarDias('2026-12-31', 2)).toBe('2027-01-02')
    expect(somarDias('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('dá o dia da semana com domingo = 0', () => {
    expect(diaDaSemana('2026-11-22')).toBe(0)
    expect(diaDaSemana('2026-11-21')).toBe(6)
  })

  it('converte "HH:mm" e minutos nos dois sentidos', () => {
    expect(horaEmMinutos('10:05')).toBe(605)
    expect(minutosEmHora(605)).toBe('10:05')
    expect(minutosEmHora(0)).toBe('00:00')
  })
})
