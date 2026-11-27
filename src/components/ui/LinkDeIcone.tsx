import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface LinkDeIconeProps {
  para: string
  rotulo: string
  children: ReactNode
}

/** Link só com ícone, do tamanho de um botão (44 px). O `rotulo` é o texto para leitores de tela. */
export function LinkDeIcone({ para, rotulo, children }: LinkDeIconeProps) {
  return (
    <Link to={para} aria-label={rotulo} className="flex h-11 w-11 items-center justify-center rounded-lg text-neutro-600 hover:bg-neutro-100">
      {children}
    </Link>
  )
}
