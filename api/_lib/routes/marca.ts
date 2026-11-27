import { ErroHttp } from '../http/ErroHttp.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import type { RepositorioBarbearias } from '../repositories/contratos.ts'
import { lerArquivoDeMarca, PASTA_PADRAO_DE_MARCA } from '../services/marca/arquivosDeMarca.ts'
import { montarManifest } from '../services/marca/manifest.ts'
import { resolverBarbeariaPublica } from '../services/tenant.ts'

/** Curto o bastante para um ícone novo aparecer no dia do deploy; longo o bastante para o navegador e o CDN não baterem na função toda hora. */
const CACHE_DA_MARCA = 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400'

interface MarcaDoHost {
  pasta: string
  nome: string | null
}

/**
 * Marca do host: a da barbearia cadastrada ou, se o host não é de ninguém, a padrão. Aqui nunca é erro: o navegador pede o
 * manifest e os ícones antes de o app saber de quem é o site, e tem de receber o neutro em vez de uma tela quebrada.
 */
async function marcaDoHost(requisicao: Request, barbearias: RepositorioBarbearias): Promise<MarcaDoHost> {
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

/** GET /site/marca/:arquivo: ícone, favicon ou apple-touch-icon da barbearia deste host (o padrão, se ela não tem o seu). */
export const consultarArquivoDeMarca: ExecutorDeRota = async ({ requisicao, parametros, obterRepositorios }) => {
  const arquivo = parametros.arquivo ?? ''
  const { barbearias } = await obterRepositorios()
  const marca = await marcaDoHost(requisicao, barbearias)
  const encontrado = await lerArquivoDeMarca(marca.pasta, arquivo)
  if (!encontrado) throw new ErroHttp(404, 'ARQUIVO_DE_MARCA_INEXISTENTE', `Arquivo de marca ${JSON.stringify(arquivo)} não existe. Esperado: icon-192.png, icon-512.png, icon-maskable-512.png, icon.svg, favicon.ico ou apple-touch-icon.png.`)
  return new Response(new Uint8Array(encontrado.bytes), { headers: cabecalhosDaMarca(encontrado.tipo) })
}
