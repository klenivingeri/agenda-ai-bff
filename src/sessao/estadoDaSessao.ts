import type { UsuarioSessaoDto } from '../../shared/contracts.ts'
import { ErroDeApi } from '@/services/apiClient.ts'

export type EstadoDaSessao =
  | { situacao: 'carregando' }
  | { situacao: 'autenticado'; usuario: UsuarioSessaoDto }
  /** `expirada`: tinha sessão e ela venceu; `nenhum`: nunca entrou ou saiu. */
  | { situacao: 'anonimo'; motivo: 'nenhum' | 'expirada' }
  | { situacao: 'erro'; mensagem: string }

/**
 * Traduz a falha de uma consulta de sessão no estado da tela. 401 é "não está logado" (ou "sessão expirou");
 * qualquer outra falha (sem conexão, 500) é erro, para a tela oferecer "tentar de novo" em vez de mandar ao login.
 */
export function estadoAposFalha(erro: unknown): EstadoDaSessao {
  if (erro instanceof ErroDeApi && erro.status === 401) {
    return { situacao: 'anonimo', motivo: erro.codigo === 'SESSAO_EXPIRADA' ? 'expirada' : 'nenhum' }
  }
  const mensagem = erro instanceof Error ? erro.message : 'Falha ao consultar a sessão.'
  return { situacao: 'erro', mensagem }
}
