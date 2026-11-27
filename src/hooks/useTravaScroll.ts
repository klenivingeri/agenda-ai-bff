import { useEffect } from 'react'

/** Impede a página de rolar por trás de um modal aberto e devolve o estado anterior ao fechar. */
export function useTravaScroll(ativa: boolean): void {
  useEffect(() => {
    if (!ativa) return
    const anterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = anterior
    }
  }, [ativa])
}
