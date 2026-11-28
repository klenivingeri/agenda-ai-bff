import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'

/** Ponte entre o `node:http` e o `fetch` padrão da web: o BFF recebe o mesmo `Request` e devolve o mesmo `Response` da web. */

async function lerCorpo(entrada: IncomingMessage): Promise<Buffer | undefined> {
  const pedacos: Buffer[] = []
  for await (const pedaco of entrada) pedacos.push(Buffer.from(pedaco as Uint8Array))
  return pedacos.length > 0 ? Buffer.concat(pedacos) : undefined
}

export async function paraRequisicao(entrada: IncomingMessage): Promise<Request> {
  const url = `http://${entrada.headers.host ?? 'localhost'}${entrada.url ?? '/'}`
  const temCorpo = entrada.method !== 'GET' && entrada.method !== 'HEAD'
  const corpo = temCorpo ? await lerCorpo(entrada) : undefined
  return new Request(url, { method: entrada.method, headers: entrada.headers as Record<string, string>, body: corpo ? new Uint8Array(corpo) : undefined })
}

export async function enviarResposta(resposta: Response, saida: ServerResponse): Promise<void> {
  const cookies = resposta.headers.getSetCookie()
  resposta.headers.forEach((valor, nome) => nome !== 'set-cookie' && saida.setHeader(nome, valor))
  if (cookies.length > 0) saida.setHeader('set-cookie', cookies)
  saida.statusCode = resposta.status
  if (!resposta.body) return void saida.end()
  Readable.fromWeb(resposta.body as Parameters<typeof Readable.fromWeb>[0]).pipe(saida)
}
