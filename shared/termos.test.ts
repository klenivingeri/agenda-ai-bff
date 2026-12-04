import { describe, expect, it } from 'vitest'
import { VERSAO_DOS_TERMOS, aceiteDosTermosPendente } from './termos.ts'

describe('aceiteDosTermosPendente', () => {
  it('desligado, ninguém fica pendente, nem o admin que nunca aceitou', () => {
    expect(aceiteDosTermosPendente(false, 'ADMIN', undefined)).toBe(false)
  })

  it('ligado, o admin sem aceite ou com versão antiga fica pendente', () => {
    expect(aceiteDosTermosPendente(true, 'ADMIN', undefined)).toBe(true)
    expect(aceiteDosTermosPendente(true, 'ADMIN', '2000-01-01')).toBe(true)
  })

  it('ligado, quem já aceitou a versão atual e quem não é admin não são perguntados', () => {
    expect(aceiteDosTermosPendente(true, 'ADMIN', VERSAO_DOS_TERMOS)).toBe(false)
    expect(aceiteDosTermosPendente(true, 'MANAGER', undefined)).toBe(false)
    expect(aceiteDosTermosPendente(true, 'BARBER', undefined)).toBe(false)
  })
})
