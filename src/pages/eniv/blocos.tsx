import type { AnchorHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

/** Peças repetidas da página do Eniv: seção com largura padrão, título com chamada e botão em forma de link. */

interface SecaoProps {
  id?: string
  className?: string
  children: ReactNode
}

export function SecaoDaPagina({ id, className, children }: SecaoProps) {
  return (
    <section id={id} className={cn('scroll-mt-20 px-4 py-16 sm:py-24', className)}>
      <div className="mx-auto w-full max-w-6xl">{children}</div>
    </section>
  )
}

interface TituloProps {
  chamada: string
  titulo: string
  texto?: string
  centralizado?: boolean
}

export function TituloDaSecao({ chamada, titulo, texto, centralizado = false }: TituloProps) {
  return (
    <div className={cn('max-w-2xl', centralizado && 'mx-auto text-center')}>
      <p className="text-sm font-semibold uppercase tracking-widest text-orange-400">{chamada}</p>
      <h2 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">{titulo}</h2>
      {texto && <p className="mt-4 text-lg leading-relaxed text-neutral-300">{texto}</p>}
    </div>
  )
}

const VARIANTES = {
  principal: 'bg-orange-500 text-neutral-950 shadow-lg shadow-orange-500/20 hover:bg-orange-400',
  secundario: 'bg-white/5 text-white ring-1 ring-white/15 hover:bg-white/10',
} as const

interface BotaoDeLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variante?: keyof typeof VARIANTES
}

export function BotaoDeLink({ variante = 'principal', className, ...resto }: BotaoDeLinkProps) {
  const base = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-bold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-300'
  return <a className={cn(base, VARIANTES[variante], className)} {...resto} />
}

/** Cartão de vidro sobre o fundo escuro. */
export function CartaoDeVidro({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/10', className)}>{children}</div>
}
