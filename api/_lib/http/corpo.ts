import { ErroHttp } from './ErroHttp.ts'

type CorpoJson = Record<string, unknown>

/**
 * Lê o corpo como objeto JSON. Exige `content-type: application/json`: um formulário de outro site
 * não consegue enviar esse tipo sem preflight, o que complementa o SameSite do cookie contra CSRF.
 */
export async function lerCorpoJson(requisicao: Request): Promise<CorpoJson> {
  const tipo = requisicao.headers.get('content-type') ?? ''
  if (!tipo.toLowerCase().startsWith('application/json')) {
    throw new ErroHttp(415, 'TIPO_NAO_SUPORTADO', `Content-Type inválido (recebido: ${JSON.stringify(tipo)}). Esperado: application/json.`)
  }
  const corpo: unknown = await requisicao.json().catch(() => null)
  if (typeof corpo === 'object' && corpo !== null && !Array.isArray(corpo)) return corpo as CorpoJson
  throw new ErroHttp(400, 'CORPO_INVALIDO', 'Corpo inválido (recebido: JSON ilegível ou que não é objeto). Esperado: objeto JSON.')
}

/** Campo de texto obrigatório. A mensagem diz o tipo recebido, nunca o valor (pode ser uma senha). */
export function exigirTexto(corpo: CorpoJson, campo: string): string {
  const valor = corpo[campo]
  if (typeof valor === 'string' && valor.length > 0) return valor
  throw new ErroHttp(400, 'CAMPO_INVALIDO', `Campo "${campo}" inválido (recebido: ${valor === undefined ? 'ausente' : typeof valor}). Esperado: texto não vazio.`)
}
