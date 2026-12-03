import { describe, expect, it } from 'vitest'
import { criarTokenDeSessao } from './sessao.ts'
import { criarTokenDoCliente, lerTokenDoCliente } from './sessaoCliente.ts'

const SEGREDO = 's'.repeat(32)
const dados = { clienteId: 'conta-1', email: 'ana@x.com', nome: 'Ana', tenant: 't1', expiraEm: 2000 }

describe('token da conta do cliente', () => {
  it('lê de volta antes de vencer', () => {
    expect(lerTokenDoCliente(criarTokenDoCliente(dados, SEGREDO), SEGREDO, 't1', 1999)).toEqual(dados)
  })

  it('recusa vencido, outro tenant, outro segredo e lixo', () => {
    const token = criarTokenDoCliente(dados, SEGREDO)
    expect(lerTokenDoCliente(token, SEGREDO, 't1', 2000)).toBeNull()
    expect(lerTokenDoCliente(token, SEGREDO, 't2', 1)).toBeNull()
    expect(lerTokenDoCliente(token, 'x'.repeat(32), 't1', 1)).toBeNull()
    expect(lerTokenDoCliente('lixo', SEGREDO, 't1', 1)).toBeNull()
  })

  it('não aceita o token da equipe como conta de cliente', () => {
    const daEquipe = criarTokenDeSessao({ membroId: 'm', tenant: 't1', expiraEm: 2000 }, SEGREDO)
    expect(lerTokenDoCliente(daEquipe, SEGREDO, 't1', 1)).toBeNull()
  })
})
