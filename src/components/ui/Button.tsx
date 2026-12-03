import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn.ts'
import { Spinner } from './Spinner.tsx'

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50'

const VARIANTES = {
  primario: 'bg-brand-default text-brand-contrast hover:bg-brand-hover active:bg-brand-pressed',
  secundario: 'bg-bg-component text-text-default ring-1 ring-neutro-200 hover:bg-neutro-100',
  perigo: 'bg-danger text-neutral-950 hover:bg-danger-hover',
  fantasma: 'text-neutro-600 hover:bg-neutro-100',
} as const

// Altura mínima de 44 px: alvo de toque confortável no celular.
const TAMANHOS = {
  normal: 'h-11 px-4 text-sm',
  icone: 'h-11 w-11 p-0',
} as const

/** Classes de botão para quem precisa de um `<Link>` com a cara de botão (navegar é link, não botão). */
export function classesDoBotao(variante: keyof typeof VARIANTES = 'primario', tamanho: keyof typeof TAMANHOS = 'normal', className?: string): string {
  return cn(BASE, VARIANTES[variante], TAMANHOS[tamanho], className)
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: keyof typeof VARIANTES
  tamanho?: keyof typeof TAMANHOS
  /** Mostra o spinner e ignora cliques, sem usar `disabled` (mantém o visual do botão). */
  carregando?: boolean
}

export function Button({ variante = 'primario', tamanho = 'normal', carregando = false, className, children, onClick, type = 'button', ...resto }: ButtonProps) {
  const classes = classesDoBotao(variante, tamanho, className)

  return (
    <button type={type} aria-busy={carregando} onClick={carregando ? undefined : onClick} className={classes} {...resto}>
      {carregando && <Spinner />}
      {children}
    </button>
  )
}
