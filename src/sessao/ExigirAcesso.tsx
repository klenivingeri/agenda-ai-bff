import type { ReactNode } from 'react'
import { papelPodeAcessar, type PaginaDoPainel } from '../../shared/permissoes.ts'
import { SemPermissao } from './SemPermissao.tsx'
import { useUsuarioLogado } from './sessaoContext.ts'

interface ExigirAcessoProps {
  pagina: PaginaDoPainel
  children: ReactNode
}

/** Mostra a página só se o papel do usuário permite. Use dentro de `ExigirSessao`. */
export function ExigirAcesso({ pagina, children }: ExigirAcessoProps) {
  const { papel } = useUsuarioLogado()
  return papelPodeAcessar(papel, pagina) ? children : <SemPermissao />
}
