import { useCallback } from 'react'
import { ErroDeApi } from '@/services/apiClient.ts'
import { useSessao } from './sessaoContext.ts'

export type ExecutarComSessao = <Resultado>(tarefa: () => Promise<Resultado>) => Promise<Resultado>

/**
 * Roda uma chamada ao BFF e, se ela voltar 401 (sessão vencida no meio do uso), recarrega a sessão:
 * o `ExigirSessao` então leva ao login. O erro continua sendo lançado para a tela mostrar a mensagem.
 */
export function useComSessaoVencida(): ExecutarComSessao {
  const { recarregar } = useSessao()
  return useCallback(
    async <Resultado,>(tarefa: () => Promise<Resultado>): Promise<Resultado> => {
      try {
        return await tarefa()
      } catch (erro) {
        if (erro instanceof ErroDeApi && erro.status === 401) await recarregar()
        throw erro
      }
    },
    [recarregar],
  )
}
