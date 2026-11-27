import { createContext, useContext } from 'react'

export type TipoDeToast = 'sucesso' | 'erro' | 'info'

export interface ContextoDeToast {
  mostrar(tipo: TipoDeToast, mensagem: string): void
}

export const ContextoToast = createContext<ContextoDeToast | null>(null)

/** Mostra um aviso rápido (sucesso, erro ou informação) no topo da tela. */
export function useToast(): ContextoDeToast {
  const contexto = useContext(ContextoToast)
  if (!contexto) throw new Error('useToast precisa estar dentro de <ToastProvider>, mas não há provider acima deste componente.')
  return contexto
}
