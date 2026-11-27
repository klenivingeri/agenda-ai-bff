import type { ReactNode } from 'react'
import { cn } from '@/lib/cn.ts'

const CLASSES =
  'fixed inset-x-0 bottom-0 z-20 border-t border-neutro-200 bg-bg-component pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.08)]'

/** Barra fixa na base da tela (total e botão principal). Respeita a área segura do iPhone. */
export function BarraDeAcao({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn(CLASSES, className)}>
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 px-4 py-3">{children}</div>
    </div>
  )
}
