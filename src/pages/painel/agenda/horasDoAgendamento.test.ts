import { describe, expect, it } from 'vitest'
import type { BarbeiroPublicoDto } from '../../../../shared/contracts.ts'
import { horaMaisProxima, horasDoDia } from './horasDoAgendamento.ts'

// 2026-12-02 é quarta (diaSemana 3).
const barbeiro: BarbeiroPublicoDto = { id: 'a', nome: 'A', horarios: [{ diaSemana: 3, expediente: { inicio: '09:00', fim: '12:00' }, almoco: { inicio: '10:00', fim: '11:00' } }, { diaSemana: 4, expediente: null, almoco: null }] }
const base = { barbeiro, funcionamento: [{ diaSemana: 4, expediente: { inicio: '08:00', fim: '09:00' } }], grade: 30 as const, atual: '' }

describe('horaMaisProxima', () => {
  it('escolhe o horário da lista que contém o clique', () => {
    expect(horaMaisProxima(['09:00', '10:00', '11:00'], '10:30')).toBe('10:00')
    expect(horaMaisProxima(['09:00', '10:00'], '08:00')).toBe('09:00')
    expect(horaMaisProxima([], '08:30')).toBe('08:30')
  })
})

describe('horasDoDia', () => {
  it('segue o expediente em passos da grade, sem o almoço e sem o horário final', () => {
    expect(horasDoDia({ ...base, data: '2026-12-02' })).toEqual(['09:00', '09:30', '11:00', '11:30'])
  })

  it('na folga do barbeiro usa o funcionamento da barbearia', () => {
    expect(horasDoDia({ ...base, data: '2026-12-03' })).toEqual(['08:00', '08:30'])
  })

  it('com a barbearia fechada deixa o dia todo aberto', () => {
    expect(horasDoDia({ ...base, data: '2026-12-04', grade: 60 })).toHaveLength(24)
  })

  it('mantém o horário atual da edição mesmo fora do expediente', () => {
    expect(horasDoDia({ ...base, data: '2026-12-02', atual: '22:00' }).at(-1)).toBe('22:00')
  })
})
