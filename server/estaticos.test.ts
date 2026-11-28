import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { cabecalhosDoArquivo, resolverArquivoEstatico } from './estaticos.ts'

const RAIZ = resolve('/app/dist')

describe('resolverArquivoEstatico', () => {
  it('resolve um arquivo dentro do dist', () => {
    expect(resolverArquivoEstatico(RAIZ, '/assets/index-ab12.js')).toBe(resolve(RAIZ, 'assets/index-ab12.js'))
  })

  it('decodifica o caminho da URL', () => {
    expect(resolverArquivoEstatico(RAIZ, '/assets/foto%20nova.png')).toBe(resolve(RAIZ, 'assets/foto nova.png'))
  })

  it('recusa sair do dist com ../, também codificado', () => {
    expect(resolverArquivoEstatico(RAIZ, '/../.env')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/assets/../../.env')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/%2e%2e/%2e%2e/.env')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/..%2F.env')).toBeNull()
  })

  it('recusa a raiz, o HTML cru do app, byte nulo e codificação quebrada', () => {
    expect(resolverArquivoEstatico(RAIZ, '/')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/app.html')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/assets/x%00.js')).toBeNull()
    expect(resolverArquivoEstatico(RAIZ, '/%E0%A4%A')).toBeNull()
  })

  it('não confunde uma pasta irmã de mesmo prefixo com o dist', () => {
    expect(resolverArquivoEstatico(RAIZ, '/../dist-secreto/chave.txt')).toBeNull()
  })
})

describe('cabecalhosDoArquivo', () => {
  it('arquivo do build tem cache de um ano e tipo certo', () => {
    expect(cabecalhosDoArquivo('/dist/assets/index-ab12.js')).toEqual({ 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' })
    expect(cabecalhosDoArquivo('/dist/assets/fonte.woff2')['content-type']).toBe('font/woff2')
  })

  it('o service worker nunca fica em cache', () => {
    expect(cabecalhosDoArquivo('/dist/sw.js')['cache-control']).toBe('no-cache')
  })

  it('extensão desconhecida sai como binário e revalida', () => {
    expect(cabecalhosDoArquivo('/dist/arquivo.xyz')).toEqual({ 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' })
  })
})
