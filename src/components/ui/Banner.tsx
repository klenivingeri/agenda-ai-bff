import { Info, TriangleAlert, X } from 'lucide-react'
import { cn } from '@/lib/cn.ts'

export type TipoDeAviso = 'info' | 'alerta'

const ESTILOS: Record<TipoDeAviso, string> = {
  info: 'bg-brand-default text-brand-contrast',
  alerta: 'bg-warning text-neutral-950',
}

interface BannerProps {
  tipo?: TipoDeAviso
  mensagem: string
  aoFechar: () => void
}

/** Aviso do site no topo da tela. Quem usa decide quando mostrar e quando esconder. */
export function Banner({ tipo = 'info', mensagem, aoFechar }: BannerProps) {
  const Icone = tipo === 'alerta' ? TriangleAlert : Info

  return (
    <div
      role={tipo === 'alerta' ? 'alert' : 'status'}
      className={cn('fixed inset-x-4 top-4 z-50 mx-auto max-w-md animate-toast-in rounded-xl shadow-xl', ESTILOS[tipo])}
    >
      <div className="flex items-start gap-3 px-4 py-3 text-sm font-medium">
        <Icone aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none" />
        <p className="min-w-0 flex-1">{mensagem}</p>
        <button type="button" aria-label="Fechar aviso" onClick={aoFechar} className="-mr-2 flex h-8 w-8 flex-none items-center justify-center rounded-lg opacity-80 hover:opacity-100">
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
