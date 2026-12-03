import { abrirSelo, selarDados } from './sessao.ts'

/** O que o cookie da conta Google guarda. `clienteId` é o ID interno da conta (`conta-<uuid>`); o e-mail já foi verificado pelo Google. */
export interface DadosDaSessaoDoCliente {
  clienteId: string
  email: string
  nome: string
  tenant: string
  /** Segundos desde 1970. */
  expiraEm: number
}

export const DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS = 30 * 24 * 60 * 60

export function criarTokenDoCliente(dados: DadosDaSessaoDoCliente, segredo: string): string {
  return selarDados(dados, segredo)
}

/** `null` se o token é lixo, de outro segredo, de outro tenant ou venceu. Nunca lança: sem sessão, o cliente cai no ID do navegador. */
export function lerTokenDoCliente(token: string, segredo: string, tenant: string, agoraEmSegundos: number): DadosDaSessaoDoCliente | null {
  const dados = abrirSelo(token, segredo)
  if (!dados) return null
  const { clienteId, email, nome, tenant: tenantDoToken, expiraEm } = dados
  if (typeof clienteId !== 'string' || typeof email !== 'string' || typeof nome !== 'string' || typeof tenantDoToken !== 'string' || typeof expiraEm !== 'number') return null
  if (tenantDoToken !== tenant || agoraEmSegundos >= expiraEm) return null
  return { clienteId, email, nome, tenant: tenantDoToken, expiraEm }
}
