import { createContext, useContext } from 'react'
import type { PerfilClienteDto } from '../../shared/contracts.ts'
import type { EstadoDoRecurso } from '@/hooks/useRecurso.ts'

export interface ContextoDaConta {
  /** Perfil do cliente: `dados.conta` é nulo enquanto ele não entrou com o Google. */
  estado: EstadoDoRecurso<PerfilClienteDto>
  /** Busca o perfil de novo; chamar depois de entrar ou sair, senão as telas seguem com a conta antiga. */
  recarregar(): Promise<void>
}

export const ContextoConta = createContext<ContextoDaConta | null>(null)

export function useConta(): ContextoDaConta {
  const contexto = useContext(ContextoConta)
  if (!contexto) throw new Error('useConta precisa estar dentro de <ContaProvider>, mas não há provider acima deste componente.')
  return contexto
}
