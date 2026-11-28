import { useState } from 'react'
import { entrarComGoogle } from '@/services/contaService.ts'
import { useConta } from './contaContext.ts'

/**
 * Entrada com o Google: troca a credencial do botão pela conta no servidor e atualiza a conta no contexto antes de `aoEntrar`
 * (senão a guarda do agendamento ainda veria "sem conta" e devolveria o cliente para o login). Compartilhado pela Home e pela tela `/entrar`.
 */
export function useEntradaComGoogle(aoEntrar: () => void) {
  const { recarregar } = useConta()
  const [erro, definirErro] = useState<string | null>(null)
  const [entrando, definirEntrando] = useState(false)

  const receber = (credencial: string): void => {
    definirErro(null)
    definirEntrando(true)
    entrarComGoogle(credencial)
      .then(recarregar)
      .then(aoEntrar)
      .catch((falha: Error) => {
        definirErro(falha.message)
        definirEntrando(false)
      })
  }

  return { erro, entrando, receber, falhar: definirErro }
}
