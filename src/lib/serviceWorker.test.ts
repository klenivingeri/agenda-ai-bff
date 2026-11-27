import { describe, expect, it } from 'vitest'
import { deveRecarregar } from './serviceWorker.ts'

describe('deveRecarregar', () => {
  it('recarrega na primeira vez e depois de um minuto', () => {
    expect(deveRecarregar(0, 1_000_000)).toBe(true)
    expect(deveRecarregar(1_000_000, 1_060_000)).toBe(true)
  })

  it('não recarrega de novo dentro do minuto, para não entrar em laço', () => {
    expect(deveRecarregar(1_000_000, 1_030_000)).toBe(false)
  })
})
