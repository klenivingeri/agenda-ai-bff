import type { ErroApiDto } from '../../../shared/contracts.ts'
import { ErroHttp } from './ErroHttp.ts'

export function respostaJson(corpo: unknown, status = 200, cabecalhos: HeadersInit = {}): Response {
  return Response.json(corpo, { status, headers: { 'cache-control': 'no-store', ...cabecalhos } })
}

function corpoDeErro(codigo: string, mensagem: string): ErroApiDto {
  return { erro: { codigo, mensagem } }
}

/** Erros esperados viram a resposta deles; qualquer outro vira 500 genérico, sem stack nem detalhe interno. */
export function respostaDeErro(erro: unknown): Response {
  if (erro instanceof ErroHttp) return respostaJson(corpoDeErro(erro.codigo, erro.message), erro.status)
  console.error('[api] erro inesperado', erro)
  return respostaJson(corpoDeErro('ERRO_INTERNO', 'Erro interno. Tente novamente em instantes.'), 500)
}
