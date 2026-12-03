import { describe, expect, it } from 'vitest'
import { clienteVerificado } from './verificacao.ts'

describe('clienteVerificado (selo)', () => {
  it('só quem tem conta Google (googleSub) é verificado', () => {
    expect(clienteVerificado({ googleSub: 'sub-ana' })).toBe(true)
    expect(clienteVerificado({})).toBe(false)
  })

  it('sem cadastro não é verificado', () => {
    expect(clienteVerificado(null)).toBe(false)
    expect(clienteVerificado(undefined)).toBe(false)
  })
})
