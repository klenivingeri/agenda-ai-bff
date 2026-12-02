import { useId } from 'react'
import { cn } from '@/lib/cn.ts'

interface InterruptorProps {
  marcado: boolean
  aoMudar: (marcado: boolean) => void
  rotulo: string
  /** Texto leve abaixo do rótulo: o que a opção faz e o que muda. */
  descricao?: string
}

function TextoDoInterruptor({ rotulo, descricao, id }: { rotulo: string; descricao?: string; id: string }) {
  return (
    <span className="min-w-0">
      <span className="block text-sm font-medium text-text-default">{rotulo}</span>
      {descricao && <span id={id} className="block text-xs text-neutro-500">{descricao}</span>}
    </span>
  )
}

/** Liga e desliga uma configuração (ex.: "Permitir que o cliente escolha o barbeiro"). */
export function Interruptor({ marcado, aoMudar, rotulo, descricao }: InterruptorProps) {
  const idDaDescricao = useId()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={marcado}
      aria-describedby={descricao ? idDaDescricao : undefined}
      onClick={() => aoMudar(!marcado)}
      className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
    >
      <TextoDoInterruptor rotulo={rotulo} descricao={descricao} id={idDaDescricao} />
      <span aria-hidden="true" className={cn('relative h-6 w-11 flex-none rounded-full transition', marcado ? 'bg-brand-default' : 'bg-neutro-300')}>
        <span className={cn('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform', marcado ? 'translate-x-5' : 'translate-x-0')} />
      </span>
    </button>
  )
}
