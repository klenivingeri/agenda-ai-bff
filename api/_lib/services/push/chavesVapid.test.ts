import { describe, expect, it } from 'vitest'
import { gerarChavesVapid } from './chavesVapid.ts'

describe('gerarChavesVapid', () => {
  it('gera chave pública de 65 bytes (ponto não comprimido) e privada de 32 bytes, em base64url', () => {
    const { publica, privada } = gerarChavesVapid()
    const bytesDaPublica = Buffer.from(publica, 'base64url')
    expect(bytesDaPublica).toHaveLength(65)
    expect(bytesDaPublica[0]).toBe(4)
    expect(Buffer.from(privada, 'base64url')).toHaveLength(32)
    expect(publica).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('gera um par diferente a cada chamada', () => {
    expect(gerarChavesVapid().privada).not.toBe(gerarChavesVapid().privada)
  })
})
