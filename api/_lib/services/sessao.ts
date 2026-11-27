import { createHmac, timingSafeEqual } from 'node:crypto'

/** O que o cookie guarda. O papel NÃO vai junto: é lido do banco a cada requisição, para trocar de papel ou desativar valer na hora. */
export interface DadosDaSessao {
  membroId: string
  tenant: string
  /** Segundos desde 1970. */
  expiraEm: number
}

export type LeituraDoToken = { estado: 'valida'; dados: DadosDaSessao } | { estado: 'expirada' } | { estado: 'invalida' }

export const DURACAO_DA_SESSAO_SEGUNDOS = 12 * 60 * 60

function assinar(corpo: string, segredo: string): Buffer {
  return createHmac('sha256', segredo).update(corpo).digest()
}

/** Gera `<dados em base64url>.<assinatura HMAC-SHA256>`. Serve a qualquer cookie assinado (equipe e cliente). */
export function selarDados(dados: object, segredo: string): string {
  const corpo = Buffer.from(JSON.stringify(dados)).toString('base64url')
  return `${corpo}.${assinar(corpo, segredo).toString('base64url')}`
}

function assinaturaConfere(corpo: string, assinatura: string, segredo: string): boolean {
  const recebida = Buffer.from(assinatura, 'base64url')
  const esperada = assinar(corpo, segredo)
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada)
}

/** Confere a assinatura (em tempo constante) e devolve o JSON de dentro; `null` para qualquer token adulterado ou malformado. */
export function abrirSelo(token: string, segredo: string): Record<string, unknown> | null {
  const [corpo, assinatura, sobra] = token.split('.')
  if (!corpo || !assinatura || sobra !== undefined || !assinaturaConfere(corpo, assinatura, segredo)) return null
  try {
    const dados: unknown = JSON.parse(Buffer.from(corpo, 'base64url').toString('utf-8'))
    return typeof dados === 'object' && dados !== null ? (dados as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** Gera o token da equipe. Exemplo: `criarTokenDeSessao({ membroId, tenant, expiraEm }, segredo)`. */
export function criarTokenDeSessao(dados: DadosDaSessao, segredo: string): string {
  return selarDados(dados, segredo)
}

function lerDados(dados: Record<string, unknown> | null): DadosDaSessao | null {
  if (!dados) return null
  const { membroId, tenant, expiraEm } = dados
  if (typeof membroId !== 'string' || typeof tenant !== 'string' || typeof expiraEm !== 'number') return null
  return { membroId, tenant, expiraEm }
}

/** Confere a assinatura e a validade. Token adulterado ou malformado é `invalida`, nunca erro. */
export function lerTokenDeSessao(token: string, segredo: string, agoraEmSegundos: number): LeituraDoToken {
  const dados = lerDados(abrirSelo(token, segredo))
  if (!dados) return { estado: 'invalida' }
  return agoraEmSegundos >= dados.expiraEm ? { estado: 'expirada' } : { estado: 'valida', dados }
}
