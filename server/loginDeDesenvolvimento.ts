import { ErroHttp } from '../api/_lib/http/ErroHttp.ts'
import type { VerificadorGoogle } from '../api/_lib/services/googleVerificador.ts'

const PREFIXO = 'dev:'

/**
 * Só do servidor local (`server/dev.ts`, com `LOGIN_DEV=1`): o Google não aceita o IP da rede como origem, então a credencial
 * `dev:email@x.com` vira essa conta sem checar o Google. O e-mail ainda precisa estar na equipe. Nunca importado pelo servidor da VM.
 */
export function criarVerificadorDeDesenvolvimento(real: VerificadorGoogle): VerificadorGoogle {
  return async (credencial, clientId) => {
    if (!credencial.startsWith(PREFIXO)) return real(credencial, clientId)
    const email = credencial.slice(PREFIXO.length).trim().toLowerCase()
    if (!email.includes('@')) throw new ErroHttp(401, 'CREDENCIAL_GOOGLE_INVALIDA', 'E-mail inválido.')
    return { email, nome: email, sub: `dev:${email}`, desenvolvimento: true }
  }
}
