import { describe, expect, it } from 'vitest'
import { conferirSenha, gerarHashDeSenha, validarSenha } from './senha.ts'

describe('senha', () => {
  it('confere a senha certa e recusa a errada', async () => {
    const hash = await gerarHashDeSenha('senha-segura-1')
    expect(await conferirSenha('senha-segura-1', hash)).toBe(true)
    expect(await conferirSenha('senha-segura-2', hash)).toBe(false)
  })

  it('gera hashes diferentes para a mesma senha (sal aleatório)', async () => {
    expect(await gerarHashDeSenha('mesma-senha-1')).not.toBe(await gerarHashDeSenha('mesma-senha-1'))
  })

  it('trata hash malformado como senha errada', async () => {
    expect(await conferirSenha('qualquer-coisa', 'nao-e-um-hash')).toBe(false)
    expect(await conferirSenha('qualquer-coisa', 'bcrypt$a$b')).toBe(false)
  })

  it('recusa senha curta dizendo o tamanho recebido, sem revelar a senha', () => {
    expect(() => validarSenha('curta')).toThrow(/5 caracteres.*ao menos 8/)
    expect(() => validarSenha('curta')).not.toThrow(/curta"/)
  })
})
