import { describe, expect, it } from 'vitest'
import { formatarTelefone, normalizarTelefone } from './telefone.ts'

describe('normalizarTelefone', () => {
  it.each([
    ['(11) 99999-8888', '5511999998888'],
    ['11 3333-4444', '551133334444'],
    ['+55 11 99999-8888', '5511999998888'],
    ['5511999998888', '5511999998888'],
  ])('%s vira %s', (digitado, esperado) => expect(normalizarTelefone(digitado)).toBe(esperado))

  it.each(['', '123', '9999-8888', '1234567890123456'])('recusa %j', (digitado) => expect(normalizarTelefone(digitado)).toBeNull())
})

describe('formatarTelefone', () => {
  it.each([
    ['5511999998888', '(11) 99999-8888'],
    ['551133334444', '(11) 3333-4444'],
    ['14155550123', '14155550123'],
  ])('%s vira %s', (guardado, esperado) => expect(formatarTelefone(guardado)).toBe(esperado))
})
