import { OAuth2Client } from 'google-auth-library'
import type { Ambiente } from '../ambiente.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { BarbeariaDoc } from '../models/documentos.ts'

export interface ContaGoogle {
  /** Sempre em minúsculas e já verificado pelo Google. */
  email: string
  nome: string
  /** Identificador estável da conta (não muda se ela trocar de e-mail). */
  sub: string
  /** Só do login local sem Google (`server/loginDeDesenvolvimento.ts`): o `sub` é falso e não pode ser gravado nem comparado. */
  desenvolvimento?: true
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
    return { email: dados.email.toLowerCase(), nome: dados.name?.trim() || dados.email, sub: dados.sub }
  }
}

/**
 * Verificador e ID do cliente OAuth que valem para a barbearia (o dela ou, sem ele, o do ambiente). Sem um dos dois, o login Google
 * está indisponível: 503. Serve ao login do cliente e ao da equipe.
 */
export function prepararLoginGoogle(barbearia: Pick<BarbeariaDoc, 'tenant' | 'googleClientId'>, ambiente: Ambiente, verificarGoogle?: VerificadorGoogle): { verificar: VerificadorGoogle; clientId: string } {
  const clientId = barbearia.googleClientId || ambiente.googleClientId
  if (verificarGoogle && clientId) return { verificar: verificarGoogle, clientId }
  throw new ErroHttp(503, 'LOGIN_GOOGLE_INDISPONIVEL', `Login com Google não configurado para a barbearia ${JSON.stringify(barbearia.tenant)} (sem googleClientId nem GOOGLE_CLIENT_ID).`)
}
