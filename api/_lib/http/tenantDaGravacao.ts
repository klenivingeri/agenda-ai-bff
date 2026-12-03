import type { Ambiente } from '../ambiente.ts'
import type { RepositorioBarbearias } from '../repositories/contratos.ts'
import { resolverTenantPublico } from '../services/tenant.ts'
import { lerTokenDeSessao } from '../services/sessao.ts'
import { lerCookie, NOME_DO_COOKIE_DE_SESSAO } from './cookies.ts'
import type { GrupoDeLeitura } from './cacheDeLeituras.ts'

export interface AlvoDaInvalidacao {
  tenant: string
  /** `undefined`: todos os grupos. */
  grupo?: GrupoDeLeitura
}

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)

/** Tenant do painel: o do cookie de sessão (assinado, sem ir ao banco), nunca o do host. */
function tenantDaSessao(requisicao: Request, ambiente: Ambiente): string | null {
  const token = lerCookie(requisicao, NOME_DO_COOKIE_DE_SESSAO)
  const leitura = token ? lerTokenDeSessao(token, ambiente.sessionSecret, agoraEmSegundos()) : null
  return leitura?.estado === 'valida' ? leitura.dados.tenant : null
}

/**
 * Que parte do cache uma gravação invalida, e de qual barbearia. Gravação do painel (`/painel`, `/auth`) pode mexer em catálogo,
 * equipe, configuração ou agenda: invalida tudo da barbearia da sessão. Agendar e cancelar pelo cliente só mexem na agenda daquela
 * barbearia (a do host). O resto (login do cliente, push, webhook) não muda o que o cache guarda; o prazo cobre qualquer exceção.
 * Nunca lança: sem tenant, nada é invalidado e vale o prazo de cada leitura.
 */
export async function alvoDaInvalidacao(requisicao: Request, caminho: string, ambiente: Ambiente, barbearias: RepositorioBarbearias): Promise<AlvoDaInvalidacao | null> {
  if (caminho.startsWith('/painel') || caminho.startsWith('/auth')) {
    const tenant = tenantDaSessao(requisicao, ambiente)
    return tenant ? { tenant } : null
  }
  if (!caminho.startsWith('/agendamentos')) return null
  const tenant = await resolverTenantPublico(requisicao, barbearias).catch(() => null)
  return tenant ? { tenant, grupo: 'agenda' } : null
}
