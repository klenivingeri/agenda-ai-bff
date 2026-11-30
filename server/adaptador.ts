import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { ErroHttp } from '../api/_lib/http/ErroHttp.ts'

/** Ponte entre o `node:http` e o `fetch` padrão da web: o BFF recebe o mesmo `Request` e devolve o mesmo `Response` da web. */

/** Nenhuma rota da API recebe corpo maior que isto (o maior é a configuração do painel, poucos KB). */
export const LIMITE_DO_CORPO_BYTES = 100 * 1024

const corpoGrande = () => new ErroHttp(413, 'CORPO_GRANDE', `Corpo maior que ${LIMITE_DO_CORPO_BYTES / 1024} KB.`)

/** Lê o corpo parando no limite: um corpo gigante é recusado sem ser carregado inteiro na memória. */
async function lerCorpo(entrada: IncomingMessage): Promise<Buffer | undefined> {
  if (Number(entrada.headers['content-length'] ?? 0) > LIMITE_DO_CORPO_BYTES) throw corpoGrande()
  const pedacos: Buffer[] = []
  let total = 0
  for await (const pedaco of entrada) {
    total += (pedaco as Uint8Array).byteLength
    if (total > LIMITE_DO_CORPO_BYTES) throw corpoGrande()
    pedacos.push(Buffer.from(pedaco as Uint8Array))
  }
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
