import { describe, expect, it } from 'vitest'
import { casarMolde, extrairCaminho, localizarRota, type ExecutorDeRota } from './roteador.ts'

const executor: ExecutorDeRota = async () => new Response('ok')

describe('roteador', () => {
  it('casa moldes com parâmetro e devolve o valor decodificado', () => {
    expect(casarMolde('/painel/servicos/:id', '/painel/servicos/abc%20d')).toEqual({ id: 'abc d' })
    expect(casarMolde('/painel/servicos/:id', '/painel/categorias/abc')).toBeNull()
    expect(casarMolde('/painel/servicos/:id', '/painel/servicos')).toBeNull()
    expect(casarMolde('/painel/servicos/:id', '/painel/servicos/a/b')).toBeNull()
  })

  it('não casa segmento com % malformado nem parâmetro vazio', () => {
    expect(casarMolde('/x/:id', '/x/%E0%A4%A')).toBeNull()
    expect(casarMolde('/x/:id', '/x/')).toBeNull()
  })

  it('prefere rota exata, aceita molde pelo método e separa 404 de 405', () => {
    const tabela = { 'GET /a/b': executor, 'PUT /a/:id': executor }
    expect(localizarRota(tabela, 'GET', '/a/b').parametros).toEqual({})
    expect(localizarRota(tabela, 'PUT', '/a/b').parametros).toEqual({ id: 'b' })
    expect(() => localizarRota(tabela, 'DELETE', '/a/b')).toThrow(/não permitido/)
    expect(() => localizarRota(tabela, 'GET', '/z')).toThrow(/não existe/)
  })

  it('tira o prefixo /api e a barra final', () => {
    expect(extrairCaminho('http://x/api/site/')).toBe('/site')
  })
})
