import { basename, extname, join, resolve, sep } from 'node:path'

/**
 * Arquivos do build (`dist/`) servidos pelo próprio servidor da VM. As regras de cache repetem o `vercel.json`: o que o Vite
 * gera tem hash no nome (imutável por um ano); o service worker nunca pode ficar em cache, senão o app não atualiza.
 */

const TIPOS_DE_CONTEUDO: Record<string, string> = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
}

const EXTENSOES_IMUTAVEIS = new Set(['.js', '.css', '.svg', '.ico', '.png', '.jpg', '.jpeg', '.woff', '.woff2', '.eot', '.ttf', '.otf'])

/** O build renomeia o HTML para este nome (vite.config.ts) para que `/` caia na rota de página e não no arquivo cru. */
const HTML_DO_APP = 'app.html'

/**
 * Caminho do arquivo no disco para o caminho da URL, ou `null` se não deve ser servido: fora de `raiz` (tentativa de
 * `../`), a própria raiz (`/`) ou o HTML do app (que só sai pela rota de página, com o nome da barbearia).
 * Exemplo: `resolverArquivoEstatico('/app/dist', '/assets/index-ab12.js')` → `/app/dist/assets/index-ab12.js`.
 */
export function resolverArquivoEstatico(raiz: string, caminhoDaUrl: string): string | null {
  const base = resolve(raiz)
  const decodificado = decodificar(caminhoDaUrl)
  if (decodificado === null || decodificado.includes('\0')) return null
  const arquivo = resolve(base, `.${decodificado}`)
  if (!arquivo.startsWith(base + sep)) return null
  return arquivo === join(base, HTML_DO_APP) ? null : arquivo
}

function decodificar(caminho: string): string | null {
  try {
    return decodeURIComponent(caminho)
  } catch {
    return null
  }
}

/** Tipo e cache do arquivo pelo nome. Extensão desconhecida sai como binário, sem cache longo. */
export function cabecalhosDoArquivo(arquivo: string): Record<string, string> {
  const extensao = extname(arquivo).toLowerCase()
  const imutavel = EXTENSOES_IMUTAVEIS.has(extensao) && basename(arquivo) !== 'sw.js'
  return {
    'content-type': TIPOS_DE_CONTEUDO[extensao] ?? 'application/octet-stream',
    'cache-control': imutavel ? 'public, max-age=31536000, immutable' : basename(arquivo) === 'sw.js' ? 'no-cache' : 'public, max-age=0, must-revalidate',
  }
}
