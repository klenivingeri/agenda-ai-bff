import { useMemo, type ReactNode } from 'react'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { buscarPerfil } from '@/services/contaService.ts'
import { ContextoConta } from './contaContext.ts'

/** Busca o perfil do cliente uma vez para todo o site: a Home, o login e a guarda do agendamento precisam saber se há conta. */
export function ContaProvider({ children }: { children: ReactNode }) {
  const { estado, recarregar } = useRecurso(buscarPerfil)
  const valor = useMemo(() => ({ estado, recarregar }), [estado, recarregar])
  return <ContextoConta.Provider value={valor}>{children}</ContextoConta.Provider>
}
