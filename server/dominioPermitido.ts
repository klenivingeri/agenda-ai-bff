import type { RepositorioBarbearias } from '../api/_lib/repositories/contratos.ts'
import { ehHostDaPaginaDoEniv } from '../shared/enivHost.ts'
import { normalizarDominio } from '../api/_lib/services/provisionamento.ts'

function normalizarOuNulo(dominio: string): string | null {
  try {
    return normalizarDominio(dominio)
  } catch {
    return null
  }
}

/**
 * Os endereços da página do próprio Eniv (`shared/enivHost.ts`) também valem, mesmo sem barbearia.
 * O Caddy pergunta isto antes de pedir um certificado para um domínio novo (TLS sob demanda, `ask`). Só vale o host que uma
 * barbearia ativa lista em `dominios`: sem isso qualquer pessoa apontaria um nome para o IP da VM e faria o servidor gastar
 * a cota de certificados da Let's Encrypt. Erro do banco sobe de propósito: sem resposta confiável, o Caddy não emite.
 */
export async function dominioPermitido(dominio: string | null, barbearias: RepositorioBarbearias): Promise<boolean> {
  const normalizado = dominio ? normalizarOuNulo(dominio) : null
  if (!normalizado) return false
  if (ehHostDaPaginaDoEniv(normalizado)) return true
  return (await barbearias.buscarAtivaPorDominio(normalizado)) !== null
}
