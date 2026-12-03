import { randomBytes } from 'node:crypto'

/**
 * Versão dos dados deste processo: sobe a cada gravação (POST, PUT, DELETE) e vale como ETag das leituras que o
 * navegador guarda. Fica na memória porque o BFF é um processo só na VM; ao reiniciar muda o prefixo, e todo
 * mundo busca de novo uma vez. Gravação feita fora do BFF (script, SQL direto) não sobe a versão: só aparece
 * quando a janela da agenda vira ou o processo reinicia.
 */
export class VersaoDosDados {
  private readonly prefixo = randomBytes(4).toString('hex')
  private contador = 0

  mudou(): void {
    this.contador += 1
  }

  atual(): string {
    return `${this.prefixo}.${this.contador}`
  }
}

/**
 * Leituras que o navegador revalida: o site público (serviços), a agenda do painel e os cadastros do admin (catálogo, equipe e
 * configuração), que quase nunca mudam e só mudam por gravação do BFF. Responder 304 vem antes da sessão, como na agenda:
 * `Vary: cookie` faz o navegador só reaproveitar a cópia de quem a recebeu, e qualquer gravação troca a versão.
 */
const CAMINHOS_REVALIDAVEIS: ReadonlySet<string> = new Set(['/site', '/painel/agenda', '/painel/catalogo', '/painel/equipe', '/painel/configuracao'])

/** A agenda também depende do relógio (o "hoje" e as ações possíveis), então a versão dela vence a cada janela. */
const JANELA_DA_AGENDA_MS = 5 * 60_000

export const ehLeitura = (metodo: string): boolean => metodo === 'GET' || metodo === 'HEAD'

/** ETag da leitura, calculado ANTES de ir ao banco; `null` se o caminho não é revalidável. */
export function etagDaLeitura(versao: VersaoDosDados, metodo: string, caminho: string, agora = Date.now()): string | null {
  if (metodo !== 'GET' || !CAMINHOS_REVALIDAVEIS.has(caminho)) return null
  const janela = caminho === '/painel/agenda' ? `.${Math.floor(agora / JANELA_DA_AGENDA_MS)}` : ''
  return `"${versao.atual()}${janela}"`
}

/** O navegador já tem esta versão? Aceita lista de ETags e o prefixo `W/` que proxies podem acrescentar. */
export function navegadorJaTem(requisicao: Request, etag: string): boolean {
  const enviados = requisicao.headers.get('if-none-match')?.split(',') ?? []
  return enviados.some((enviado) => enviado.trim().replace(/^W\//, '') === etag)
}

/** `no-cache` não proíbe guardar: obriga a perguntar antes de usar. `Vary` separa usuários e barbearias no mesmo navegador. */
function cabecalhosDeRevalidacao(etag: string): Record<string, string> {
  return { etag, 'cache-control': 'private, no-cache', vary: 'cookie, x-tenant-id' }
}

export function respostaNaoModificada(etag: string): Response {
  return new Response(null, { status: 304, headers: cabecalhosDeRevalidacao(etag) })
}

/** Só respostas de sucesso ganham ETag; erro nunca é guardado. */
export function comRevalidacao(resposta: Response, etag: string): Response {
  if (!resposta.ok) return resposta
  for (const [nome, valor] of Object.entries(cabecalhosDeRevalidacao(etag))) resposta.headers.set(nome, valor)
  return resposta
}
