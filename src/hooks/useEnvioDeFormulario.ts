import { useState, type SubmitEvent } from 'react'

export interface EnvioDeFormulario {
  enviar: (evento: SubmitEvent<HTMLFormElement>) => void
  carregando: boolean
  /** Mensagem do último erro, ou `null`. Some ao enviar de novo. */
  erro: string | null
}

/**
 * Cuida do ciclo de um formulário: impede o envio duplo, mostra o carregando e guarda a mensagem do erro.
 * A tarefa lança `Error` com a mensagem a mostrar; o texto do erro é o que o usuário lê.
 */
export function useEnvioDeFormulario(tarefa: () => Promise<void>): EnvioDeFormulario {
  const [carregando, definirCarregando] = useState(false)
  const [erro, definirErro] = useState<string | null>(null)

  const enviar = (evento: SubmitEvent<HTMLFormElement>): void => {
    evento.preventDefault()
    if (carregando) return
    definirCarregando(true)
    definirErro(null)
    tarefa()
      .catch((falha: unknown) => definirErro(falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.'))
      .finally(() => definirCarregando(false))
  }

  return { enviar, carregando, erro }
}
