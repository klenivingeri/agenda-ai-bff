import { comRevalidacao, navegadorJaTem, respostaNaoModificada } from '../http/revalidacao.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { montarSitePublico } from '../services/sitePublico.ts'
import { resolverTenantPublico } from '../services/tenant.ts'

/** Quanto o site montado de uma barbearia fica na memória; o painel que mexe no catálogo ou na configuração o limpa na hora. */
const VALIDADE_DO_SITE_MS = 60_000

/**
 * GET /site: o site público da barbearia, montado uma vez e servido a todos os clientes dela (as 5 consultas saem do banco só quando
 * o cache vence ou o painel muda algo). O ETag é a versão do conteúdo: o navegador só baixa de novo quando algo que ele vê mudou,
 * e um agendamento de outro cliente não o invalida.
 */
export const consultarSitePublico: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios, leituras }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const padroes = { googleClientId: ambiente.googleClientId, vapidPublicKey: ambiente.vapidPublicKey }
  const site = await leituras.obter(tenant, 'site', 'site', VALIDADE_DO_SITE_MS, () => montarSitePublico(tenant, repositorios, padroes))
  const etag = `"${site.versao}"`
  if (navegadorJaTem(requisicao, etag)) return respostaNaoModificada(etag)
  return comRevalidacao(respostaJson(site), etag)
}
