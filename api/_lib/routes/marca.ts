import { ErroHttp } from '../http/ErroHttp.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import type { RepositorioBarbearias } from '../repositories/contratos.ts'
import { lerArquivoDeMarca, PASTA_PADRAO_DE_MARCA } from '../services/marca/arquivosDeMarca.ts'
import { montarManifest, montarManifestDoPainel } from '../services/marca/manifest.ts'
import { DESCRICAO_DO_ENIV, injetarMarcaNoHtml, lerHtmlDoApp, paraPaginaDoPainel } from '../services/marca/paginaInicial.ts'
import { ehCaminhoDoPainel } from '../../../shared/caminhoDoPainel.ts'
import { ehHostDaPaginaDoEniv } from '../../../shared/enivHost.ts'
import { lerHostDaRequisicao, resolverBarbeariaPublica } from '../services/tenant.ts'

/** Curto o bastante para um ícone novo aparecer no dia do deploy; longo o bastante para o navegador e o CDN não baterem na função toda hora. */
const CACHE_DA_MARCA = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'

/** Nome mostrado (título, manifest e prévia do link) quando o host é o da página do próprio Eniv. */
const NOME_DO_ENIV = 'Eniv'

interface MarcaDoHost {
  pasta: string
  nome: string | null
}

/**
 * Marca do host: a da barbearia cadastrada ou, se o host não é de ninguém, a padrão. Aqui nunca é erro: o navegador pede o
 * manifest e os ícones antes de o app saber de quem é o site, e tem de receber o neutro em vez de uma tela quebrada.
 */
async function marcaDoHost(requisicao: Request, barbearias: RepositorioBarbearias): Promise<MarcaDoHost> {
  if (ehHostDaPaginaDoEniv(lerHostDaRequisicao(requisicao))) return { pasta: PASTA_PADRAO_DE_MARCA, nome: NOME_DO_ENIV }
  try {
    const barbearia = await resolverBarbeariaPublica(requisicao, barbearias)
    return { pasta: barbearia.tenant, nome: barbearia.nome }
  } catch (erro) {
    if (erro instanceof ErroHttp) return { pasta: PASTA_PADRAO_DE_MARCA, nome: null }
    throw erro
  }
}

/** `Vary: Host` porque a mesma URL devolve coisas diferentes por domínio; sem ele um cache no meio misturaria as barbearias. */
const cabecalhosDaMarca = (tipo: string): Record<string, string> => ({ 'content-type': tipo, 'cache-control': CACHE_DA_MARCA, vary: 'Host' })

/** GET /site/manifest.webmanifest: nome e ícones da barbearia deste host. */
export const consultarManifestDoSite: ExecutorDeRota = async ({ requisicao, obterRepositorios }) => {
  const { barbearias } = await obterRepositorios()
  const marca = await marcaDoHost(requisicao, barbearias)
  return respostaJson(montarManifest(marca.nome), 200, cabecalhosDaMarca('application/manifest+json'))
}

/** GET /site/manifest-painel.webmanifest: o app do painel (outro app, abre em /painel) da barbearia deste host. */
export const consultarManifestDoPainel: ExecutorDeRota = async ({ requisicao, obterRepositorios }) => {
  const { barbearias } = await obterRepositorios()
  const marca = await marcaDoHost(requisicao, barbearias)
  return respostaJson(montarManifestDoPainel(marca.nome), 200, cabecalhosDaMarca('application/manifest+json'))
}

/** GET /site/marca/:arquivo: ícone, favicon ou apple-touch-icon da barbearia deste host (o padrão, se ela não tem o seu). */
export const consultarArquivoDeMarca: ExecutorDeRota = async ({ requisicao, parametros, obterRepositorios }) => {
  const arquivo = parametros.arquivo ?? ''
  const { barbearias } = await obterRepositorios()
  const marca = await marcaDoHost(requisicao, barbearias)
  const encontrado = await lerArquivoDeMarca(marca.pasta, arquivo)
  if (!encontrado) throw new ErroHttp(404, 'ARQUIVO_DE_MARCA_INEXISTENTE', `Arquivo de marca ${JSON.stringify(arquivo)} não existe. Esperado: icon-192.png, icon-512.png, icon-maskable-512.png, icon.svg, favicon.ico ou apple-touch-icon.png.`)
  return new Response(new Uint8Array(encontrado.bytes), { headers: cabecalhosDaMarca(encontrado.tipo) })
}

/** GET /site/pagina?caminho=/painel/...: o HTML do app com o nome e a imagem da barbearia deste host, para a prévia ao compartilhar o link. Em `/painel`, com o manifest do painel. */
export const consultarPaginaDoSite: ExecutorDeRota = async ({ requisicao, obterRepositorios }) => {
  const html = await lerHtmlDoApp()
  if (!html) throw new ErroHttp(404, 'HTML_DO_APP_INEXISTENTE', 'dist/app.html não existe. Esperado: rodar npm run build antes de servir a página.')
  const { barbearias } = await obterRepositorios()
  const marca = await marcaDoHost(requisicao, barbearias)
  const origem = `https://${lerHostDaRequisicao(requisicao)}`
  const cabecalhos = { ...cabecalhosDaMarca('text/html; charset=utf-8'), 'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600' }
  const descricao = ehHostDaPaginaDoEniv(lerHostDaRequisicao(requisicao)) ? DESCRICAO_DO_ENIV : undefined
  const pagina = injetarMarcaNoHtml(html, marca.nome, origem, descricao)
  const doPainel = ehCaminhoDoPainel(new URL(requisicao.url).searchParams.get('caminho') ?? '')
  return new Response(doPainel ? paraPaginaDoPainel(pagina, marca.nome) : pagina, { headers: cabecalhos })
}
