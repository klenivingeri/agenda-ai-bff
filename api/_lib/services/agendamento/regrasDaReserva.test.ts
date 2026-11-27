import { describe, expect, it } from 'vitest'
import type { Ocupacao } from '../../repositories/contratos.ts'
import { escolherBarbeiro, statusInicial } from './regrasDaReserva.ts'

const ocupacao = (barbeiroId: string | null): Ocupacao => ({ barbeiroId, inicio: new Date('2026-11-22T12:00:00Z'), fim: new Date('2026-11-22T13:00:00Z') })

describe('statusInicial', () => {
  it.each([
    ['AUTO', true, 'CONFIRMED'],
    ['AUTO', false, 'AWAITING_CONTACT'],
    ['MANUAL', true, 'PENDING_APPROVAL'],
    ['MANUAL', false, 'PENDING_APPROVAL'],
  ] as const)('modo %s com contato confirmado=%s nasce %s', (modo, confirmado, esperado) => {
    expect(statusInicial(modo, confirmado)).toBe(esperado)
  })
})

describe('escolherBarbeiro', () => {
  it('escolhe o barbeiro com menos atendimentos no dia', () => {
    expect(escolherBarbeiro(['a', 'b'], [ocupacao('a'), ocupacao('a'), ocupacao('b')])).toBe('b')
  })

  it('empata pelo primeiro da lista e ignora agendamento sem barbeiro', () => {
    expect(escolherBarbeiro(['a', 'b'], [ocupacao(null)])).toBe('a')
  })

  it('sem barbeiro livre devolve nulo', () => {
    expect(escolherBarbeiro([], [])).toBeNull()
  })
})
