import { lerCookie, NOME_DO_COOKIE_DE_CLIENTE } from '../../http/cookies.ts'
import { lerIdDoNavegador } from '../agendamento/validacaoPedido.ts'
import { lerTokenDoCliente, type DadosDaSessaoDoCliente } from '../sessaoCliente.ts'

/** A conta Google da requisição, se há cookie válido deste tenant. */
export function lerContaDaRequisicao(requisicao: Request, segredo: string, tenant: string, agoraEmSegundos: number): DadosDaSessaoDoCliente | null {
  const token = lerCookie(requisicao, NOME_DO_COOKIE_DE_CLIENTE)
  return token ? lerTokenDoCliente(token, segredo, tenant, agoraEmSegundos) : null
}

/**
 * Quem é o cliente: a conta Google (ID `conta-<uuid>`, do cookie) ou, sem sessão, o ID do navegador do cabeçalho `x-cliente-id`.
 * O cabeçalho só aceita UUID puro, então ninguém assume uma conta mandando o ID dela no cabeçalho.
 */
export function identificarCliente(requisicao: Request, segredo: string, tenant: string, agoraEmSegundos: number): string {
  const conta = lerContaDaRequisicao(requisicao, segredo, tenant, agoraEmSegundos)
  return conta ? conta.clienteId : lerIdDoNavegador(requisicao)
}
