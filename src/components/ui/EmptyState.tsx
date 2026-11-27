import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface EmptyStateProps {
  icone: LucideIcon
  titulo: string
  descricao?: string
  /** Botão ou link com a próxima ação possível (ex.: "Agendar"). */
  acao?: ReactNode
}

/** Tela ou bloco sem conteúdo: explica por quê e, quando existe, oferece o próximo passo. */
export function EmptyState({ icone: Icone, titulo, descricao, acao }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-neutro-300 px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-default/10 text-brand-default">
        <Icone aria-hidden="true" className="h-7 w-7" />
      </span>
      <h2 className="text-base font-semibold text-text-default">{titulo}</h2>
      {descricao && <p className="max-w-sm text-sm text-neutro-500">{descricao}</p>}
      {acao}
    </div>
  )
}
