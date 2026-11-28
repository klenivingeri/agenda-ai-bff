import { describe, expect, it } from 'vitest'
import { bancoDoAmbiente, lerAmbiente } from './ambiente.ts'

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

  it('com DATABASE_URL usa o PostgreSQL e dispensa as variáveis do Mongo', () => {
    const ambiente = lerAmbiente({ DATABASE_URL: ' postgres://u:p@10.0.0.5:5432/app ', SESSION_SECRET: SEGREDO })
    expect(ambiente).toEqual({ databaseUrl: 'postgres://u:p@10.0.0.5:5432/app', sessionSecret: SEGREDO })
    expect(bancoDoAmbiente(ambiente)).toEqual({ tipo: 'postgres', url: 'postgres://u:p@10.0.0.5:5432/app' })
  })

  it('com as duas, o PostgreSQL tem prioridade (durante a migração o Mongo segue configurado)', () => {
    const ambiente = lerAmbiente({ ...valido, DATABASE_URL: 'postgres://localhost/app' })
    expect(bancoDoAmbiente(ambiente)).toEqual({ tipo: 'postgres', url: 'postgres://localhost/app' })
    // A migração lê o Mongo (origem) e escreve no Postgres (destino) com o mesmo ambiente.
    expect(ambiente).toMatchObject({ mongodbUri: 'mongodb://localhost', mongodbDb: 'barber' })
  })

  it('sem DATABASE_URL usa o Mongo, e a falta é explicada pelas duas opções', () => {
    expect(bancoDoAmbiente(lerAmbiente(valido))).toEqual({ tipo: 'mongo', uri: 'mongodb://localhost', db: 'barber' })
    expect(() => lerAmbiente({ SESSION_SECRET: SEGREDO })).toThrow(/MONGODB_URI ausente.*ou DATABASE_URL/)
  })

  it('não imprime segredos quando nenhum banco está configurado', () => {
    expect(() => bancoDoAmbiente({ mongodbUri: undefined, mongodbDb: undefined, databaseUrl: undefined })).toThrow(/ausentes: databaseUrl, mongodbUri, mongodbDb/)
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
