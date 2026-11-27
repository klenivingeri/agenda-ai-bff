import { useEffect, useRef } from 'react'
import { desenharBotaoDoGoogle } from '@/services/googleIdentity.ts'

interface BotaoGoogleProps {
  /** ID do cliente OAuth da barbearia (`site.integracoes.googleClientId`). */
  clientId: string
  aoReceber: (credencial: string) => void
  aoFalhar: (mensagem: string) => void
}

const LARGURA_DO_BOTAO = 280

/** Botão oficial "Continuar com o Google". Os callbacks ficam em refs: trocá-los não redesenha o botão. */
export function BotaoGoogle({ clientId, aoReceber, aoFalhar }: BotaoGoogleProps) {
  const lugar = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ aoReceber, aoFalhar })

  useEffect(() => {
    callbacks.current = { aoReceber, aoFalhar }
  })

  useEffect(() => {
    const elemento = lugar.current
    if (!elemento) return
    desenharBotaoDoGoogle(elemento, clientId, LARGURA_DO_BOTAO, (credencial) => callbacks.current.aoReceber(credencial)).catch((erro: Error) => callbacks.current.aoFalhar(erro.message))
  }, [clientId])

  return <div ref={lugar} className="flex min-h-11 justify-center" />
}
