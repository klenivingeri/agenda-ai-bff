import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { lerArquivoDeMarca } from './arquivosDeMarca.ts'

let raiz = ''

beforeAll(() => {
  raiz = mkdtempSync(join(tmpdir(), 'marca-'))
  mkdirSync(join(raiz, '_default'))
  mkdirSync(join(raiz, 'casa'))
  writeFileSync(join(raiz, '_default', 'icon-192.png'), 'padrao-192')
  writeFileSync(join(raiz, '_default', 'favicon.ico'), 'padrao-favicon')
  writeFileSync(join(raiz, 'casa', 'icon-192.png'), 'casa-192')
})

afterAll(() => rmSync(raiz, { recursive: true, force: true }))

const texto = (bytes: Uint8Array | undefined): string => (bytes ? Buffer.from(bytes).toString() : '')

describe('lerArquivoDeMarca', () => {
  it('entrega o arquivo da barbearia quando ela tem', async () => {
    const arquivo = await lerArquivoDeMarca('casa', 'icon-192.png', raiz)
    expect(texto(arquivo?.bytes)).toBe('casa-192')
    expect(arquivo?.tipo).toBe('image/png')
  })

  it('completa com o padrão o que falta à barbearia, e entrega o padrão a quem não tem pasta', async () => {
    expect(texto((await lerArquivoDeMarca('casa', 'favicon.ico', raiz))?.bytes)).toBe('padrao-favicon')
    expect(texto((await lerArquivoDeMarca('sem-pasta', 'icon-192.png', raiz))?.bytes)).toBe('padrao-192')
  })

  it('recusa nome fora da lista e tenant que tenta sair da pasta', async () => {
    expect(await lerArquivoDeMarca('casa', '../_default/icon-192.png', raiz)).toBeNull()
    expect(await lerArquivoDeMarca('casa', 'meta.json', raiz)).toBeNull()
    expect(texto((await lerArquivoDeMarca('../casa', 'icon-192.png', raiz))?.bytes)).toBe('padrao-192')
  })

  it('devolve null quando nem o padrão tem o arquivo', async () => {
    expect(await lerArquivoDeMarca('casa', 'icon-512.png', raiz)).toBeNull()
  })
})
