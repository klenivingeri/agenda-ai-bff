import type { ReactNode } from 'react'
import { ContextoSessao } from './sessaoContext.ts'
import { useGerenciarSessao } from './useGerenciarSessao.ts'

/** Disponibiliza a sessão da equipe para o painel. Fica só nas rotas `/painel`: o site do cliente não consulta sessão. */
export function SessaoProvider({ children }: { children: ReactNode }) {
  return <ContextoSessao.Provider value={useGerenciarSessao()}>{children}</ContextoSessao.Provider>
}
