import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { montarSitePublico } from '../services/sitePublico.ts'
import { resolverTenantPublico } from '../services/tenant.ts'

export const consultarSitePublico: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const padroes = { googleClientId: ambiente.googleClientId, vapidPublicKey: ambiente.vapidPublicKey }
  return respostaJson(await montarSitePublico(tenant, repositorios, padroes))
}
