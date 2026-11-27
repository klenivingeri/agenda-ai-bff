import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { criarAplicacaoPadrao, type AplicacaoFetch } from '../api/_lib/aplicacao.ts'

/**
 * Servidor local do BFF: o mesmo `fetch` que a Vercel executa, atrás de um `node:http`.
 * O Vite repassa `/api` para cá (vite.config.ts). Rode com `npm run api:dev`.
 */

const PORTA_PADRAO = 3001

async function lerCorpo(entrada: IncomingMessage): Promise<Buffer | undefined> {
  const pedacos: Buffer[] = []
  for await (const pedaco of entrada) pedacos.push(Buffer.from(pedaco as Uint8Array))
  return pedacos.length > 0 ? Buffer.concat(pedacos) : undefined
}

async function paraRequisicao(entrada: IncomingMessage): Promise<Request> {
  const url = `http://${entrada.headers.host ?? 'localhost'}${entrada.url ?? '/'}`
  const temCorpo = entrada.method !== 'GET' && entrada.method !== 'HEAD'
  const corpo = temCorpo ? await lerCorpo(entrada) : undefined
  return new Request(url, { method: entrada.method, headers: entrada.headers as Record<string, string>, body: corpo ? new Uint8Array(corpo) : undefined })
}

async function enviarResposta(resposta: Response, saida: ServerResponse): Promise<void> {
  const cookies = resposta.headers.getSetCookie()
  resposta.headers.forEach((valor, nome) => nome !== 'set-cookie' && saida.setHeader(nome, valor))
  if (cookies.length > 0) saida.setHeader('set-cookie', cookies)
  saida.statusCode = resposta.status
  if (!resposta.body) return void saida.end()
  Readable.fromWeb(resposta.body as Parameters<typeof Readable.fromWeb>[0]).pipe(saida)
}

function criarServidor(aplicacao: AplicacaoFetch) {
  return createServer((entrada, saida) => {
    paraRequisicao(entrada)
      .then(aplicacao)
      .then((resposta) => enviarResposta(resposta, saida))
      .catch((erro: unknown) => {
        console.error('[dev] falha ao atender a requisição', erro)
        saida.statusCode = 500
        saida.end()
      })
  })
}

const porta = Number(process.env.API_PORT ?? PORTA_PADRAO)
criarServidor(criarAplicacaoPadrao()).listen(porta, () => console.log(`[api] http://localhost:${porta}/api`))
