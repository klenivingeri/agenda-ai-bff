import { describe, expect, it } from 'vitest'
import { lerBloqueio } from './validacaoPedidoDaEquipe.ts'

describe('lerBloqueio', () => {
  it('aceita hora cheia e data real; barbeiroId é opcional e vai em minúsculas', () => {
    expect(lerBloqueio({ data: '2026-12-03', hora: '14:00' })).toEqual({ data: '2026-12-03', hora: '14:00' })
    expect(lerBloqueio({ data: '2026-12-03', hora: '08:00', barbeiroId: 'A'.repeat(24) })).toEqual({ data: '2026-12-03', hora: '08:00', barbeiroId: 'a'.repeat(24) })
  })

  it('recusa hora que não é cheia, hora fora do dia e data que não existe', () => {
    expect(() => lerBloqueio({ data: '2026-12-03', hora: '14:30' })).toThrow()
    expect(() => lerBloqueio({ data: '2026-12-03', hora: '24:00' })).toThrow()
    expect(() => lerBloqueio({ data: '2026-02-30', hora: '14:00' })).toThrow()
  })
})
