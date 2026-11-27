import { useCallback } from 'react'
import { useRecurso, type Recurso } from '@/hooks/useRecurso.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

/**
 * Carrega um recurso do painel ao abrir a tela (catálogo, configuração, equipe) e expõe como buscar de novo.
 * Um 401 no meio do uso leva ao login. `buscar` precisa ter identidade estável (função de módulo).
 */
export function useRecursoDoPainel<Dados>(buscar: () => Promise<Dados>): Recurso<Dados> {
  const comSessao = useComSessaoVencida()
  const buscarComSessao = useCallback(() => comSessao(buscar), [comSessao, buscar])
  return useRecurso(buscarComSessao)
}
