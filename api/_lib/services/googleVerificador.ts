import { OAuth2Client } from 'google-auth-library'
import { ErroHttp } from '../http/ErroHttp.ts'

export interface ContaGoogle {
  /** Sempre em minúsculas e já verificado pelo Google. */
  email: string
  nome: string
}

/**
 * Valida a credencial (ID token) que o botão do Google entrega ao navegador, contra o ID do cliente OAuth da barbearia
 * (cada barbearia pode ter o seu). Injetado para os testes usarem uma classe fake.
 */
export type VerificadorGoogle = (credencial: string, clientId: string) => Promise<ContaGoogle>

/** Verificador real: confere assinatura, validade e `aud` (o ID do cliente OAuth). Guarda um cliente por ID para reaproveitar o cache das chaves do Google. */
export function criarVerificadorGoogle(): VerificadorGoogle {
  const clientes = new Map<string, OAuth2Client>()
  const clienteDe = (clientId: string): OAuth2Client => {
    const existente = clientes.get(clientId)
    if (existente) return existente
    const novo = new OAuth2Client(clientId)
    clientes.set(clientId, novo)
    return novo
  }
  return async (credencial, clientId) => {
    const ticket = await clienteDe(clientId).verifyIdToken({ idToken: credencial, audience: clientId }).catch(() => null)
    const dados = ticket?.getPayload()
    if (!dados?.email || !dados.email_verified) {
      throw new ErroHttp(401, 'CREDENCIAL_GOOGLE_INVALIDA', 'Credencial do Google inválida ou com e-mail não verificado. Entre de novo.')
    }
    return { email: dados.email.toLowerCase(), nome: dados.name?.trim() || dados.email }
  }
}
