import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { lerAmbiente } from '../api/_lib/ambiente.ts'
import { criarAplicacaoPadrao, criarProvedorDeRepositorios, type AplicacaoFetch } from '../api/_lib/aplicacao.ts'
import { ErroHttp } from '../api/_lib/http/ErroHttp.ts'
import { respostaDeErro } from '../api/_lib/http/respostas.ts'
import type { Repositorios } from '../api/_lib/repositories/contratos.ts'
import { enviarResposta, paraRequisicao } from './adaptador.ts'
import { dominioPermitido } from './dominioPermitido.ts'
import { cabecalhosDoArquivo, resolverArquivoEstatico } from './estaticos.ts'
import { escolherRegra, ipDoCliente, Limitador } from './limitador.ts'

/**
 * Servidor da VM: o BFF (`/api`), os arquivos do build (`dist/`) e a página com a marca da barbearia, tudo num processo só.
 * O Caddy fica na frente (HTTPS, certificado por domínio) e repassa o `Host` original, que é de onde sai o tenant.
 * Fica em 127.0.0.1: só o Caddy alcança. Rode com `npm run servidor` depois de `npm run build`.
 */

const PORTA_PADRAO = 3000
const HOST_PADRAO = '127.0.0.1'
const RAIZ_DO_BUILD = resolve(process.cwd(), 'dist')
const ENDERECOS_LOCAIS = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])

const ehApi = (caminho: string): boolean => caminho === '/api' || caminho.startsWith('/api/')

/**
 * A pergunta do Caddy vem direto do processo dele, sem `X-Forwarded-For`; toda requisição repassada de um visitante o traz.
 * Assim `/interno/*` não responde a quem chega pela internet, mesmo passando pelo proxy.
 */
const veioDoCaddy = (entrada: IncomingMessage): boolean => ENDERECOS_LOCAIS.has(entrada.socket.remoteAddress ?? '') && !entrada.headers['x-forwarded-for']

async function servirArquivo(entrada: IncomingMessage, saida: ServerResponse, caminho: string): Promise<boolean> {
  const arquivo = resolverArquivoEstatico(RAIZ_DO_BUILD, caminho)
  const informacoes = arquivo ? await stat(arquivo).catch(() => null) : null
  if (!arquivo || !informacoes?.isFile()) return false
  saida.writeHead(200, { ...cabecalhosDoArquivo(arquivo), 'content-length': informacoes.size })
  if (entrada.method === 'HEAD') saida.end()
  else await pipeline(createReadStream(arquivo), saida)
  return true
}

/** Todo caminho que não é API nem arquivo do build abre o app: o HTML sai da rota de página, com a marca do host. */
async function servirPagina(entrada: IncomingMessage, saida: ServerResponse, aplicacao: AplicacaoFetch): Promise<void> {
  const requisicao = await paraRequisicao(entrada)
  const endereco = new URL('/api/site/pagina', requisicao.url)
  endereco.searchParams.set('caminho', new URL(entrada.url ?? '/', 'http://local').pathname)
  const pagina = new Request(endereco, { headers: requisicao.headers })
  await enviarResposta(await aplicacao(pagina), saida)
}

async function responderDominio(entrada: IncomingMessage, saida: ServerResponse, obterRepositorios: () => Promise<Repositorios>): Promise<void> {
  const dominio = new URL(entrada.url ?? '/', 'http://local').searchParams.get('domain')
  const { barbearias } = await obterRepositorios()
  saida.statusCode = (await dominioPermitido(dominio, barbearias)) ? 200 : 404
  saida.end()
}

const limitador = new Limitador()

/** Barra o excesso de requisições de um IP com 429. Devolve `true` quando já respondeu. */
async function barrouPorExcesso(entrada: IncomingMessage, saida: ServerResponse, caminho: string): Promise<boolean> {
  const { balde, regra } = escolherRegra(entrada.method ?? 'GET', caminho)
  const resultado = limitador.consumir(balde, ipDoCliente(entrada), regra)
  if (resultado.permitido) return false
  const erro = new ErroHttp(429, 'MUITAS_REQUISICOES', 'Muitas requisições. Aguarde um instante e tente de novo.')
  const resposta = respostaDeErro(erro)
  resposta.headers.set('retry-after', String(resultado.esperarSegundos))
  await enviarResposta(resposta, saida)
  return true
}

async function atender(entrada: IncomingMessage, saida: ServerResponse, aplicacao: AplicacaoFetch, obterRepositorios: () => Promise<Repositorios>): Promise<void> {
  const caminho = new URL(entrada.url ?? '/', 'http://local').pathname
  const leitura = entrada.method === 'GET' || entrada.method === 'HEAD'
  if (caminho === '/interno/dominio-valido' && veioDoCaddy(entrada)) return responderDominio(entrada, saida, obterRepositorios)
  if (leitura && !ehApi(caminho) && (await servirArquivo(entrada, saida, caminho))) return
  if (await barrouPorExcesso(entrada, saida, caminho)) return
  if (ehApi(caminho)) return enviarResposta(await aplicacao(await paraRequisicao(entrada)), saida)
  if (leitura) return servirPagina(entrada, saida, aplicacao)
  saida.statusCode = 404
  saida.end()
}

/** Erro esperado (corpo grande demais, por exemplo) responde com o status dele; o resto é 500 sem detalhe. */
async function responderFalha(erro: unknown, saida: ServerResponse): Promise<void> {
  if (erro instanceof ErroHttp && !saida.headersSent) return enviarResposta(respostaDeErro(erro), saida)
  console.error('[servidor] falha ao atender a requisição', erro)
  if (!saida.headersSent) saida.statusCode = 500
  saida.end()
}

function criarServidor(aplicacao: AplicacaoFetch, obterRepositorios: () => Promise<Repositorios>) {
  return createServer((entrada, saida) => {
    atender(entrada, saida, aplicacao, obterRepositorios).catch((erro: unknown) => responderFalha(erro, saida))
  })
}

const obterRepositorios = criarProvedorDeRepositorios(lerAmbiente(process.env))
const servidor = criarServidor(criarAplicacaoPadrao(obterRepositorios), obterRepositorios)
const porta = Number(process.env.PORT ?? PORTA_PADRAO)
const host = process.env.HOST ?? HOST_PADRAO

// Conexões lentas (slowloris) não podem prender o servidor: cabeçalhos em 10 s, requisição inteira em 30 s, ociosa em 5 s.
servidor.headersTimeout = 10_000
servidor.requestTimeout = 30_000
servidor.keepAliveTimeout = 5_000

servidor.listen(porta, host, () => console.log(`[servidor] http://${host}:${porta}`))
// O gerenciador de processos (systemd/pm2) manda SIGTERM ao reiniciar: termina as respostas em andamento antes de sair.
process.on('SIGTERM', () => servidor.close(() => process.exit(0)))
