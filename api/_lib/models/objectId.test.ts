import { describe, expect, it } from 'vitest'
import { ObjectId } from './objectId.ts'

describe('ObjectId', () => {
  it('gera ids de 24 caracteres hexadecimais, todos diferentes', () => {
    const ids = Array.from({ length: 5000 }, () => new ObjectId().toHexString())
    for (const id of ids) expect(id).toMatch(/^[0-9a-f]{24}$/)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('guarda um id existente em minúsculas, sem alterar o valor', () => {
    expect(new ObjectId('6B0998A201F079F4728D4964').toHexString()).toBe('6b0998a201f079f4728d4964')
    expect(String(new ObjectId('6b0998a201f079f4728d4964'))).toBe('6b0998a201f079f4728d4964')
  })

  it('recusa texto fora do formato dizendo o valor recebido', () => {
    expect(() => new ObjectId('abc')).toThrow(/Id inválido \(recebido: "abc"\)\. Esperado: 24 caracteres hexadecimais/)
    expect(() => new ObjectId('z'.repeat(24))).toThrow(/Id inválido/)
  })

  it('isValid só aceita texto de 24 caracteres hexadecimais', () => {
    expect(ObjectId.isValid('6b0998a201f079f4728d4964')).toBe(true)
    for (const ruim of ['', 'abc', '6b0998a201f079f4728d496', 123, null, undefined, {}, '012345678901']) expect(ObjectId.isValid(ruim)).toBe(false)
  })

  it('vira texto no JSON e compara por valor', () => {
    const id = new ObjectId()
    expect(JSON.stringify({ id })).toBe(`{"id":"${id.toHexString()}"}`)
    expect(id.equals(new ObjectId(id.toHexString()))).toBe(true)
    expect(id.equals(id.toHexString().toUpperCase())).toBe(true)
    expect(id.equals(new ObjectId())).toBe(false)
  })
})
