import { lerAmbiente, type Ambiente } from './ambiente.ts'
import { criarPool } from './db/pool.ts'
import { CacheDeLeituras } from './http/cacheDeLeituras.ts'
import { respostaDeErro } from './http/respostas.ts'
import { comRevalidacao, ehLeitura, etagDaLeitura, navegadorJaTem, respostaNaoModificada, VersaoDosDados } from './http/revalidacao.ts'
import { extrairCaminho, localizarRota, type TabelaDeRotas } from './http/roteador.ts'
import { alvoDaInvalidacao } from './http/tenantDaGravacao.ts'
import type { Repositorios } from './repositories/contratos.ts'
import { BarbeariasEmCache } from './repositories/postgres/barbeariasEmCache.ts'
import { criarRepositoriosPostgres } from './repositories/postgres/index.ts'
import { ROTAS } from './routes/index.ts'
import { criarVerificadorGoogle, type VerificadorGoogle } from './services/googleVerificador.ts'
import { ClienteMercadoPago, type ApiDeAssinaturas } from './services/mercadoPago.ts'
import { transportarPorWebPush, type TransportePush } from './services/push/envio.ts'

interface DependenciasDaAplicacao {
  ambiente: Ambiente
  obterRepositorios: () => Promise<Repositorios>
  rotas: TabelaDeRotas
  verificarGoogle?: VerificadorGoogle
  transportarPush?: TransportePush
  mercadoPago?: ApiDeAssinaturas
}

export type AplicacaoFetch = (requisicao: Request) => Promise<Response>

/** Monta o `fetch` da API com as dependências injetadas. Qualquer erro vira resposta padronizada. */
export function criarAplicacao(dependencias: DependenciasDaAplicacao): AplicacaoFetch {
  const { ambiente, obterRepositorios, rotas, verificarGoogle, transportarPush, mercadoPago } = dependencias
  const versao = new VersaoDosDados()
  const leituras = new CacheDeLeituras()

  const atender = async (requisicao: Request): Promise<Response> => {
    const caminho = extrairCaminho(requisicao.url)
    // Antes de qualquer consulta ao banco: se o navegador já tem esta versão, responde 304 sem corpo.
    const etag = etagDaLeitura(versao, requisicao.method, caminho)
    if (etag && navegadorJaTem(requisicao, etag)) return respostaNaoModificada(etag)
    const { executar, parametros } = localizarRota(rotas, requisicao.method, caminho)
    const resposta = await executar({ requisicao, caminho, parametros, ambiente, obterRepositorios, leituras, verificarGoogle, transportarPush, mercadoPago })
    return etag ? comRevalidacao(resposta, etag) : resposta
  }

  const aposGravar = async (requisicao: Request): Promise<void> => {
    const alvo = await alvoDaInvalidacao(requisicao, extrairCaminho(requisicao.url), ambiente, (await obterRepositorios()).barbearias).catch(() => null)
    if (alvo) leituras.invalidar(alvo.tenant, alvo.grupo)
  }
  return protegerComVersao(atender, versao, aposGravar)
}

/** Erro vira resposta padronizada; e qualquer gravação, deu certo ou não, invalida o que o navegador e o cache do servidor guardaram (errar para o lado seguro). */
function protegerComVersao(atender: AplicacaoFetch, versao: VersaoDosDados, aposGravar: (requisicao: Request) => Promise<void>): AplicacaoFetch {
  return async (requisicao) => {
    try {
      return await atender(requisicao)
    } catch (erro) {
      return respostaDeErro(erro)
    } finally {
      if (!ehLeitura(requisicao.method)) {
        versao.mudou()
        // Antes da resposta sair: quem lê logo depois de gravar já enxerga o dado novo.
        await aposGravar(requisicao)
      }
    }
  }
}

/** Repositórios do PostgreSQL (`DATABASE_URL`). O pool é criado uma vez e reaproveitado pelo processo todo, e a barbearia fica em cache de memória. */
export function criarProvedorDeRepositorios(ambiente: Ambiente): () => Promise<Repositorios> {
  const doBanco = criarRepositoriosPostgres(criarPool(ambiente.databaseUrl))
  const repositorios = { ...doBanco, barbearias: new BarbeariasEmCache(doBanco.barbearias) }
  return async () => repositorios
}

/**
 * Aplicação de produção e de desenvolvimento: ambiente real e o banco configurado. Quem precisa dos repositórios fora das
 * rotas (o servidor da VM, na checagem de domínio) cria o provedor e o passa aqui, para haver uma conexão só.
 */
export function criarAplicacaoPadrao(obterRepositoriosDoChamador?: () => Promise<Repositorios>, verificarGoogle: VerificadorGoogle = criarVerificadorGoogle()): AplicacaoFetch {
  const ambiente = lerAmbiente(process.env)
  const obterRepositorios = obterRepositoriosDoChamador ?? criarProvedorDeRepositorios(ambiente)
  const mercadoPago = ambiente.mercadoPagoToken ? new ClienteMercadoPago(ambiente.mercadoPagoToken) : undefined
  return criarAplicacao({ ambiente, obterRepositorios, rotas: ROTAS, verificarGoogle, transportarPush: transportarPorWebPush, mercadoPago })
}
