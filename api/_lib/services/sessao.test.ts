import { describe, expect, it } from 'vitest'
import { criarTokenDeSessao, lerTokenDeSessao } from './sessao.ts'

const SEGREDO = 's'.repeat(32)
const dados = { membroId: 'abc', tenant: 'tenant-1', expiraEm: 2000 }

describe('token de sessão', () => {
  it('lê de volta o que foi assinado, antes de vencer', () => {
    const token = criarTokenDeSessao(dados, SEGREDO)
    expect(lerTokenDeSessao(token, SEGREDO, 1999)).toEqual({ estado: 'valida', dados })
  })

  it('marca como expirada a partir do instante de validade', () => {
    const token = criarTokenDeSessao(dados, SEGREDO)
    expect(lerTokenDeSessao(token, SEGREDO, 2000)).toEqual({ estado: 'expirada' })
  })

  it('recusa assinatura de outro segredo e dados adulterados', () => {
    const token = criarTokenDeSessao(dados, SEGREDO)
    expect(lerTokenDeSessao(token, 'x'.repeat(32), 1)).toEqual({ estado: 'invalida' })
    const [, assinatura] = token.split('.')
    const forjado = Buffer.from(JSON.stringify({ ...dados, membroId: 'admin' })).toString('base64url')
    expect(lerTokenDeSessao(`${forjado}.${assinatura}`, SEGREDO, 1)).toEqual({ estado: 'invalida' })
  })

  it('trata lixo como inválido, sem lançar erro', () => {
    for (const lixo of ['', 'a', 'a.b', 'a.b.c', '..', 'não é token']) {
      expect(lerTokenDeSessao(lixo, SEGREDO, 1)).toEqual({ estado: 'invalida' })
    }
  })
})
