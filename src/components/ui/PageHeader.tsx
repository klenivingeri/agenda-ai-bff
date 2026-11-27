import type { ReactNode } from 'react'

interface PageHeaderProps {
  titulo: string
  descricao?: string
  acoes?: ReactNode
}

/** Título da página, com a barra da marca embaixo, e as ações da tela (botões) à direita. */
export function PageHeader({ titulo, descricao, acoes }: PageHeaderProps) {
  return (
    <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-text-default">{titulo}</h1>
        <div aria-hidden="true" className="mt-2 h-1 w-16 rounded-full bg-brand-default" />
        {descricao && <p className="mt-2 text-sm text-neutro-500">{descricao}</p>}
      </div>
      {acoes}
    </header>
  )
}
