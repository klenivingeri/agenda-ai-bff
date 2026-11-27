import { useEffect, useRef, useState } from 'react'
import { calcularVisibilidade } from '@/lib/rolagem.ts'

const paginaRola = (): boolean => document.documentElement.scrollHeight > window.innerHeight + 1

/** `true` enquanto o menu em pílula deve aparecer: some ao rolar para baixo e volta ao rolar para cima. */
export function useOcultarAoRolar(): boolean {
  const [visivel, setVisivel] = useState(true)
  const memoria = useRef({ anterior: 0, visivel: true })

  useEffect(() => {
    const aoRolar = () => {
      const estado = memoria.current
      const proximo = calcularVisibilidade(window.scrollY, estado.anterior, paginaRola(), estado.visivel)
      estado.anterior = window.scrollY
      if (proximo === estado.visivel) return
      estado.visivel = proximo
      setVisivel(proximo)
    }
    window.addEventListener('scroll', aoRolar, { passive: true })
    return () => window.removeEventListener('scroll', aoRolar)
  }, [])

  return visivel
}
