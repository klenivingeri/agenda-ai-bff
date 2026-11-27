import { describe, expect, it } from 'vitest'
import { lerAmbiente } from './ambiente.ts'

const SEGREDO = 'a'.repeat(32)
const valido = { MONGODB_URI: 'mongodb://localhost', MONGODB_DB: 'barber', SESSION_SECRET: SEGREDO }

describe('lerAmbiente', () => {
  it('lê as variáveis válidas', () => {
    expect(lerAmbiente(valido)).toEqual({ mongodbUri: 'mongodb://localhost', mongodbDb: 'barber', sessionSecret: SEGREDO })
  })

  it('diz qual variável falta', () => {
    expect(() => lerAmbiente({ ...valido, MONGODB_URI: undefined })).toThrow(/MONGODB_URI ausente/)
    expect(() => lerAmbiente({ ...valido, MONGODB_DB: '  ' })).toThrow(/MONGODB_DB ausente/)
  })

  it('aceita a chave de dados ausente e lê a presente', () => {
    const chave = 'ab'.repeat(32)
    expect(lerAmbiente(valido).dataEncryptionKey).toBeUndefined()
    expect(lerAmbiente({ ...valido, DATA_ENCRYPTION_KEY: chave }).dataEncryptionKey).toBe(chave)
  })

  it('recusa chave de dados fora do formato dizendo o tamanho', () => {
    expect(() => lerAmbiente({ ...valido, DATA_ENCRYPTION_KEY: 'curta' })).toThrow(/DATA_ENCRYPTION_KEY inválida \(5 caracteres\)/)
  })

  it('recusa segredo curto dizendo o tamanho', () => {
    expect(() => lerAmbiente({ ...valido, SESSION_SECRET: 'curto' })).toThrow(/SESSION_SECRET curta demais \(5 caracteres\)/)
  })
})
