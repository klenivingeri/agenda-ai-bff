import { createContext, useContext } from 'react'
import type { SitePublicoDto } from '../../shared/contracts.ts'

export interface ContextoDoSite {
  site: SitePublicoDto
  /**
   * `true` quando este `site` veio do servidor agora; `false` quando é a cópia guardada no navegador
   * (servidor ainda respondendo ou fora do ar). O aviso só aparece com `true` (docs/explore.md, 8.7).
   */
  confirmado: boolean
}

export const ContextoSite = createContext<ContextoDoSite | null>(null)

export function useSite(): ContextoDoSite {
  const contexto = useContext(ContextoSite)
  if (!contexto) throw new Error('useSite precisa estar dentro de <SiteProvider>, mas não há provider acima deste componente.')
  return contexto
}
