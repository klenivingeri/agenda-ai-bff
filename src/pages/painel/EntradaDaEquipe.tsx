import { useState } from 'react'
import { BotaoGoogle } from '@/components/BotaoGoogle.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Spinner } from '@/components/ui/Spinner.tsx'
import { ErroDeApi } from '@/services/apiClient.ts'
import { loginGoogleDisponivel } from '@/services/googleIdentity.ts'
import { useSessao } from '@/sessao/sessaoContext.ts'
import { useSite } from '@/site/siteContext.ts'

import { EntradaDeDesenvolvimento, LOGIN_DE_DESENVOLVIMENTO } from './EntradaDeDesenvolvimento.tsx'

const MENSAGEM_GENERICA = 'Não foi possível entrar agora. Tente de novo em instantes.'

/** Só a recusa do acesso (401 e 403) tem uma mensagem útil para quem entra; qualquer outra falha do servidor vira a genérica. */
const mensagemDaFalha = (falha: unknown): string => (falha instanceof ErroDeApi && (falha.status === 401 || falha.status === 403) ? falha.message : MENSAGEM_GENERICA)

/** Envia a credencial do Google ao BFF; `entrar` só muda a sessão se o e-mail estiver na equipe, senão rejeita com a mensagem a mostrar. */
function useEntradaDaEquipe() {
  const { entrar } = useSessao()
  const [erro, definirErro] = useState<string | null>(null)
  const [entrando, definirEntrando] = useState(false)

  const receber = (credencial: string): void => {
    definirErro(null)
    definirEntrando(true)
    entrar({ credencial }).catch((falha: unknown) => {
      definirErro(mensagemDaFalha(falha))
      definirEntrando(false)
    })
  }

  return { erro, entrando, receber, falhar: definirErro }
}

/**
 * Login da equipe só com o Google. O BFF aceita apenas quem tem o e-mail cadastrado na equipe da barbearia. Em caso de sucesso a
 * sessão muda e a página de login redireciona sozinha.
 */
export function EntradaDaEquipe() {
  const { googleClientId } = useSite().site.integracoes
  const { erro, entrando, receber, falhar } = useEntradaDaEquipe()

  if (!LOGIN_DE_DESENVOLVIMENTO && !loginGoogleDisponivel(googleClientId)) return <MensagemDeErro mensagem="O login com Google ainda não foi configurado para esta barbearia. Fale com o suporte do Eniv." />

  return (
    <div className="flex flex-col items-center gap-3">
      {LOGIN_DE_DESENVOLVIMENTO ? <EntradaDeDesenvolvimento aoReceber={receber} /> : <BotaoGoogle clientId={googleClientId} aoReceber={receber} aoFalhar={falhar} />}
      {entrando && <p role="status" className="flex items-center gap-2 text-sm text-neutro-500"><Spinner /> Entrando…</p>}
      <MensagemDeErro mensagem={erro} />
    </div>
  )
}
