import { describe, expect, it } from 'vitest'
import { clienteVerificado, ehContaGoogle } from './verificacao.ts'

const NAVEGADOR = '11111111-1111-4111-8111-111111111111'

describe('clienteVerificado (selo)', () => {
  it('só quem tem e-mail no banco é verificado', () => {
    expect(clienteVerificado({ clienteId: 'ana@x.com' })).toBe(true)
    expect(clienteVerificado({ clienteId: NAVEGADOR })).toBe(false)
  })

  it('sem cadastro não é verificado', () => {
    expect(clienteVerificado(null)).toBe(false)
    expect(clienteVerificado(undefined)).toBe(false)
  })

  it('só e-mail conta como conta Google, UUID não', () => {
    expect(ehContaGoogle('ana@x.com')).toBe(true)
    expect(ehContaGoogle(NAVEGADOR)).toBe(false)
  })
})
