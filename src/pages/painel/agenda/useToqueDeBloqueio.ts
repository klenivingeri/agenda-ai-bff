import { useEffect, useRef, useState } from 'react'
import { useToast } from '@/components/ui/toastContext.ts'

/** Quanto a linha vermelha leva para atravessar a grade: curto, porque é para emergência. Só no fim o bloqueio vai ao banco. */
export const DURACAO_DO_BLOQUEIO_MS = 1200

export type AcaoDeBloqueio = 'bloquear' | 'desbloquear'

/** A hora cheia (minutos desde 00:00) em que a linha está carregando, e o que acontece quando ela chegar ao fim. */
export interface BloqueioPendente {
  minutos: number
  acao: AcaoDeBloqueio
}

const mensagemDaFalha = (falha: unknown): string => (falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.')

/** Roda `confirmar` uma vez por vez: falha vira aviso (a hora fica como estava) e `aoTerminar` roda de qualquer jeito. */
function useEnvio(confirmar: (alvo: BloqueioPendente) => Promise<void>, aoTerminar: () => void) {
  const { mostrar } = useToast()
  const enviando = useRef(false)
  const enviar = async (alvo: BloqueioPendente): Promise<void> => {
    enviando.current = true
    try {
      await confirmar(alvo)
    } catch (falha) {
      mostrar('erro', mensagemDaFalha(falha))
    }
    enviando.current = false
    aoTerminar()
  }
  return { enviar, enviando }
}

/**
 * Bloquear e desbloquear funcionam como um toque que precisa terminar: `alternar` começa a carregar; tocar de novo na mesma
 * hora cancela e nada é enviado. Quando o tempo acaba, `confirmar` roda (a chamada ao servidor); se falha, o erro vira aviso e
 * a hora fica como estava. Sair da tela no meio também cancela. Depois de enviado, novos toques esperam a resposta.
 */
export function useToqueDeBloqueio(confirmar: (pendente: BloqueioPendente) => Promise<void>) {
  const [pendente, definirPendente] = useState<BloqueioPendente | null>(null)
  const relogio = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const { enviar, enviando } = useEnvio(confirmar, () => definirPendente(null))

  useEffect(() => () => clearTimeout(relogio.current), [])

  const alternar = (alvo: BloqueioPendente): void => {
    if (enviando.current) return
    clearTimeout(relogio.current)
    const cancelando = pendente?.minutos === alvo.minutos
    definirPendente(cancelando ? null : alvo)
    if (!cancelando) relogio.current = setTimeout(() => void enviar(alvo), DURACAO_DO_BLOQUEIO_MS)
  }

  return { pendente, alternar }
}
