import { describe, expect, it } from 'vitest'
import { cifrar, decifrar, hashDoTelefone } from './cifra.ts'

const CHAVE = 'ab'.repeat(32)
const OUTRA_CHAVE = 'cd'.repeat(32)

describe('cifra do telefone', () => {
  it('devolve o texto original ao decifrar', () => {
    expect(decifrar(cifrar('5511999998888', CHAVE), CHAVE)).toBe('5511999998888')
  })

  it('não guarda o telefone em claro e gera um texto novo a cada vez', () => {
    const primeiro = cifrar('5511999998888', CHAVE)
    expect(primeiro).not.toContain('5511999998888')
    expect(cifrar('5511999998888', CHAVE)).not.toBe(primeiro)
  })

  it('recusa chave errada e texto adulterado', () => {
    const cifrado = cifrar('5511999998888', CHAVE)
    expect(() => decifrar(cifrado, OUTRA_CHAVE)).toThrow()
    const [iv, etiqueta] = cifrado.split('.')
    expect(() => decifrar(`${iv}.${etiqueta}.${Buffer.from('outro').toString('base64')}`, CHAVE)).toThrow()
  })

  it('falha claro, com 500, sem a chave configurada', () => {
    expect(() => cifrar('5511999998888', undefined)).toThrow(/DATA_ENCRYPTION_KEY/)
    expect(() => decifrar('a.b.c', '')).toThrow(/DATA_ENCRYPTION_KEY/)
  })

  it('recusa texto cifrado em formato inválido dizendo o que veio', () => {
    expect(() => decifrar('sem-separador', CHAVE)).toThrow(/1 partes/)
  })
})

describe('índice cego do telefone', () => {
  it('é o mesmo para o mesmo telefone, com ou sem máscara, e diferente para outro', () => {
    const hash = hashDoTelefone('5511999998888', CHAVE)
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
    expect(hashDoTelefone('+55 (11) 99999-8888', CHAVE)).toBe(hash)
    expect(hashDoTelefone('5511999997777', CHAVE)).not.toBe(hash)
  })

  it('depende da chave e não repete a chave de cifra (subchave derivada)', () => {
    expect(hashDoTelefone('5511999998888', OUTRA_CHAVE)).not.toBe(hashDoTelefone('5511999998888', CHAVE))
  })

  it('telefone vazio não tem índice, e sem chave falha em vez de gerar um valor fraco', () => {
    expect(hashDoTelefone('', CHAVE)).toBeUndefined()
    expect(hashDoTelefone('abc', CHAVE)).toBeUndefined()
    expect(() => hashDoTelefone('5511999998888', undefined)).toThrow(/DATA_ENCRYPTION_KEY/)
  })
})
