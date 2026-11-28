import { createContext, useContext } from 'react'
import type { LoginGooglePedidoDto, UsuarioSessaoDto } from '../../shared/contracts.ts'
import type { EstadoDaSessao } from './estadoDaSessao.ts'

export interface ContextoDaSessao {
  estado: EstadoDaSessao
  /** Rejeita com `ErroDeApi` quando a credencial é recusada ou o e-mail não está na equipe; o estado só muda em caso de sucesso. */
  entrar(pedido: LoginGooglePedidoDto): Promise<void>
  sair(): Promise<void>
  recarregar(): Promise<void>
}

export const ContextoSessao = createContext<ContextoDaSessao | null>(null)

export function useSessao(): ContextoDaSessao {
  const contexto = useContext(ContextoSessao)
  if (!contexto) throw new Error('useSessao precisa estar dentro de <SessaoProvider>, mas não há provider acima deste componente.')
  return contexto
}

/** Usuário logado. Só para telas atrás de `ExigirSessao`: fora dela não há usuário e isto lança erro. */
export function useUsuarioLogado(): UsuarioSessaoDto {
  const { estado } = useSessao()
  if (estado.situacao !== 'autenticado') throw new Error(`useUsuarioLogado usado sem sessão ativa (situação: ${estado.situacao}). Use dentro de <ExigirSessao>.`)
  return estado.usuario
}
