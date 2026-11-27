import { useEffect, type RefObject } from 'react'

/** Leva o foco do teclado para o elemento ao montar (ex.: o modal que acabou de abrir). */
export function useFocoInicial(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    ref.current?.focus()
  }, [ref])
}
