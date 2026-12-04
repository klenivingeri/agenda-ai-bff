import { cn } from '@/lib/cn.ts'
import type { SecaoLegal } from './tipos.ts'

function Lista({ secoes, classeDoLink }: { secoes: readonly SecaoLegal[]; classeDoLink: string }) {
  return (
    <ul className="space-y-1">
      {secoes.map((secao) => (
        <li key={secao.id}>
          <a href={`#${secao.id}`} className={cn('block rounded-md px-2 py-1.5 text-sm leading-snug', classeDoLink)}>{secao.titulo}</a>
        </li>
      ))}
    </ul>
  )
}

interface IndiceProps {
  secoes: readonly SecaoLegal[]
  /** Cores dos links, para combinar com a casca (escura do Eniv ou do tema do negócio). */
  classeDoLink: string
  classeDoPainel: string
}

/** No celular, o índice é um `<details>` nativo (abre e fecha sem JavaScript); no computador, fica fixo ao lado da folha. */
export function IndiceDoDocumento({ secoes, classeDoLink, classeDoPainel }: IndiceProps) {
  return (
    <>
      <details className={cn('rounded-xl p-3 lg:hidden', classeDoPainel)}>
        <summary className="cursor-pointer text-sm font-semibold">Neste documento</summary>
        <nav aria-label="Seções do documento" className="mt-2"><Lista secoes={secoes} classeDoLink={classeDoLink} /></nav>
      </details>
      <nav aria-label="Seções do documento" className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto lg:block">
        <p className="px-2 pb-2 text-sm font-semibold">Neste documento</p>
        <Lista secoes={secoes} classeDoLink={classeDoLink} />
      </nav>
    </>
  )
}
