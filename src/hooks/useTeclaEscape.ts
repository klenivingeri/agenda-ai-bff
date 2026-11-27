import { useEffect, useRef } from 'react'

/** Quem está montado, do mais antigo ao mais novo: o Esc só vale para o último (modal aberto por cima de outro). */
const pilha: object[] = []

/** Chama `aoPressionar` quando a tecla Esc é apertada, enquanto o componente estiver montado e for o mais recente. */
export function useTeclaEscape(aoPressionar: () => void): void {
  const ultimo = useRef(aoPressionar)

  useEffect(() => {
    ultimo.current = aoPressionar
  }, [aoPressionar])

  useEffect(() => {
    const ficha = {}
    pilha.push(ficha)
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape' && pilha.at(-1) === ficha) ultimo.current()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => {
      pilha.splice(pilha.indexOf(ficha), 1)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [])
}
