import { describe, expect, it } from 'vitest'
import { lerAmbiente } from './ambiente.ts'

const SEGREDO = 'a'.repeat(32)
const valido = { DATABASE_URL: 'postgres://u:p@10.0.0.5:5432/app', SESSION_SECRET: SEGREDO }

describe('lerAmbiente', () => {
  it('lê as variáveis válidas e apara os espaços', () => {
    expect(lerAmbiente({ ...valido, DATABASE_URL: ' postgres://u:p@10.0.0.5:5432/app ' })).toMatchObject({ databaseUrl: 'postgres://u:p@10.0.0.5:5432/app', sessionSecret: SEGREDO })
  })

  it('diz qual variável falta, sem imprimir segredos', () => {
    expect(() => lerAmbiente({ SESSION_SECRET: SEGREDO })).toThrow(/DATABASE_URL ausente/)
    expect(() => lerAmbiente({ ...valido, DATABASE_URL: '  ' })).toThrow(/DATABASE_URL ausente/)
    expect(() => lerAmbiente({ DATABASE_URL: valido.DATABASE_URL })).toThrow(/SESSION_SECRET ausente/)
  })

  it('as variáveis do Mongo são opcionais: só a migração dos dados as usa', () => {
    expect(lerAmbiente(valido)).toMatchObject({ mongodbUri: undefined, mongodbDb: undefined })
    expect(lerAmbiente({ ...valido, MONGODB_URI: 'mongodb://localhost', MONGODB_DB: 'barber' })).toMatchObject({ mongodbUri: 'mongodb://localhost', mongodbDb: 'barber' })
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
