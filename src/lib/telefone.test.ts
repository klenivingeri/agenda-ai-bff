import { describe, expect, it } from 'vitest'
import { formatarTelefone, mascararTelefone, normalizarTelefone } from './telefone.ts'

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
    ['11943210987', '(11) 94321-0987'],
    ['1133334444', '(11) 3333-4444'],
    ['447911123456', '447911123456'],
  ])('%s vira %s', (guardado, esperado) => expect(formatarTelefone(guardado)).toBe(esperado))
})

describe('mascararTelefone', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['16', '(16'],
    ['169', '(16) 9'],
    ['1699999', '(16) 9999-9'],
    ['1633334444', '(16) 3333-4444'],
    ['16999999999', '(16) 99999-9999'],
    ['5516999999999', '(16) 99999-9999'],
    ['(16) 99999-9999 99', '(16) 99999-9999'],
  ])('%s vira %s', (digitado, esperado) => expect(mascararTelefone(digitado)).toBe(esperado))
})
