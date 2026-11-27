import { describe, expect, it } from 'vitest'
import { descreverDiaEHora, descreverMes } from './dias.ts'

describe('descreverDiaEHora', () => {
  it('mostra o dia, o dia da semana e a hora no fuso da barbearia', () => {
    expect(descreverDiaEHora('2026-11-23T13:00:00.000Z', 'America/Sao_Paulo')).toBe('23 · segunda-feira · 10:00')
  })

  it('usa o dia do fuso da barbearia, não o do instante em UTC', () => {
    expect(descreverDiaEHora('2026-12-01T01:30:00.000Z', 'America/Sao_Paulo')).toBe('30 · segunda-feira · 22:30')
  })
})

describe('descreverMes', () => {
  it('mostra o mês por extenso e o ano', () => {
    expect(descreverMes('2026-11-25')).toBe('novembro de 2026')
  })
})
