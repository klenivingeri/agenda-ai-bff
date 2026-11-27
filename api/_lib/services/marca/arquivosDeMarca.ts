import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tenantValido } from '../tenant.ts'

/** Pasta de `branding/` usada quando a barbearia não tem a sua, ou lhe falta um arquivo. Não é de nenhuma barbearia. */
export const PASTA_PADRAO_DE_MARCA = '_default'

/** Os únicos arquivos servidos por `/api/site/marca/:arquivo`, com o tipo de cada um. A lista fechada impede ler caminhos fora de `branding/`. */
export const TIPOS_DOS_ARQUIVOS_DE_MARCA: Readonly<Record<string, string>> = {
  'icon-192.png': 'image/png',
  'icon-512.png': 'image/png',
  'icon-maskable-512.png': 'image/png',
  'icon.svg': 'image/svg+xml',
  'favicon.ico': 'image/x-icon',
  'apple-touch-icon.png': 'image/png',
}

export interface ArquivoDeMarca {
  bytes: Uint8Array
  tipo: string
}

/** Na Vercel os arquivos entram na função por `includeFiles` (vercel.json) e ficam sob o diretório de trabalho; no dev também. */
const raizDeMarca = (): string => join(process.cwd(), 'branding')

async function lerSeExistir(caminho: string): Promise<Uint8Array | null> {
  return readFile(caminho).catch(() => null)
}

/**
 * Arquivo de marca da barbearia, ou o do `_default` quando ela não tem o seu. `null` se o nome não é um dos permitidos.
 * Exemplo: `await lerArquivoDeMarca('casa-do-joao', 'icon-192.png')`.
 */
export async function lerArquivoDeMarca(pasta: string, arquivo: string, raiz = raizDeMarca()): Promise<ArquivoDeMarca | null> {
  const tipo = TIPOS_DOS_ARQUIVOS_DE_MARCA[arquivo]
  if (!tipo) return null
  const daBarbearia = tenantValido(pasta) ? await lerSeExistir(join(raiz, pasta, arquivo)) : null
  const bytes = daBarbearia ?? (await lerSeExistir(join(raiz, PASTA_PADRAO_DE_MARCA, arquivo)))
  return bytes ? { bytes, tipo } : null
}
