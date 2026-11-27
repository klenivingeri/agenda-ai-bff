import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn.ts'

const VARIANTES = {
  neutro: 'bg-neutro-100 text-neutro-600',
  marca: 'bg-brand-default/15 text-brand-default',
  /* Status em tom pastel, com o mesmo texto nos dois temas. */
  sucesso: 'bg-success text-neutral-950',
  alerta: 'bg-warning text-neutral-950',
  perigo: 'bg-danger text-neutral-950',
} as const

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variante?: keyof typeof VARIANTES
}

export function Badge({ variante = 'neutro', className, ...resto }: BadgeProps) {
  return (
    <span
      className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold', VARIANTES[variante], className)}
      {...resto}
    />
  )
}
