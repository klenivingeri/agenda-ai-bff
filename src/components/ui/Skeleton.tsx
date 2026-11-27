import { cn } from '@/lib/cn.ts'

/** Bloco pulsante que ocupa o lugar do conteúdo enquanto ele carrega. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('h-14 animate-pulse rounded-xl bg-neutro-200', className)} />
}
