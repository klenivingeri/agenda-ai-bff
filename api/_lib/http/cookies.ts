import { DURACAO_DA_SESSAO_SEGUNDOS } from '../services/sessao.ts'
import { DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS } from '../services/sessaoCliente.ts'

export const NOME_DO_COOKIE_DE_SESSAO = 'bh_sessao'
export const NOME_DO_COOKIE_DE_CLIENTE = 'bh_cliente'

/** Lê um cookie da requisição. Devolve `null` se não existe. */
export function lerCookie(requisicao: Request, nome: string): string | null {
  const cabecalho = requisicao.headers.get('cookie') ?? ''
  for (const par of cabecalho.split(';')) {
    const [chave, ...valor] = par.trim().split('=')
    if (chave === nome) return valor.join('=')
  }
  return null
}

/** Atrás do proxy da Vercel a requisição chega como http; o `x-forwarded-proto` diz o que o navegador usou. */
export function requisicaoEhSegura(requisicao: Request): boolean {
  return requisicao.headers.get('x-forwarded-proto') === 'https' || new URL(requisicao.url).protocol === 'https:'
}

function montarCookie(nome: string, valor: string, segundos: number, segura: boolean): string {
  const atributos = [`${nome}=${valor}`, 'Path=/', `Max-Age=${segundos}`, 'HttpOnly', 'SameSite=Lax']
  if (segura) atributos.push('Secure')
  return atributos.join('; ')
}

/** Cookie de sessão: HttpOnly (o JavaScript da página não lê), SameSite=Lax e Secure em HTTPS. */
export function cookieDeSessao(token: string, segura: boolean): string {
  return montarCookie(NOME_DO_COOKIE_DE_SESSAO, token, DURACAO_DA_SESSAO_SEGUNDOS, segura)
}

export function cookieDeSessaoEncerrada(segura: boolean): string {
  return montarCookie(NOME_DO_COOKIE_DE_SESSAO, '', 0, segura)
}

/** Cookie da conta Google do cliente: mesmos atributos do da equipe, validade maior. */
export function cookieDeCliente(token: string, segura: boolean): string {
  return montarCookie(NOME_DO_COOKIE_DE_CLIENTE, token, DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS, segura)
}

export function cookieDeClienteEncerrado(segura: boolean): string {
  return montarCookie(NOME_DO_COOKIE_DE_CLIENTE, '', 0, segura)
}
