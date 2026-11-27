import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn.ts'

interface CabecalhoDaSecaoProps {
  titulo: string
  selo?: ReactNode
  aberta: boolean
  idDoConteudo: string
  aoAlternar: () => void
}

function CabecalhoDaSecao({ titulo, selo, aberta, idDoConteudo, aoAlternar }: CabecalhoDaSecaoProps) {
  return (
    <button
      type="button"
      aria-expanded={aberta}
      aria-controls={idDoConteudo}
      onClick={aoAlternar}
      className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-3 text-left"
    >
      <span className="font-semibold uppercase tracking-wide text-text-default">{titulo}</span>
      <span className="flex items-center gap-2">
        {selo}
        <ChevronDown aria-hidden="true" className={cn('h-5 w-5 text-neutro-400 transition-transform', aberta && 'rotate-180')} />
      </span>
    </button>
  )
}

interface ConteudoDaSecaoProps {
  id: string
  aberta: boolean
  children: ReactNode
}

function ConteudoDaSecao({ id, aberta, children }: ConteudoDaSecaoProps) {
  const classes = cn('grid transition-[grid-template-rows] duration-300', aberta ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')

  return (
    <div id={id} inert={!aberta} className={classes}>
      <div className="min-h-0 overflow-hidden">
        <div className="space-y-2 px-3 pb-3 pt-1">{children}</div>
      </div>
    </div>
  )
}

interface SecaoProps {
  titulo: string
  /** Selo ao lado do título (ex.: contador de serviços escolhidos). */
  selo?: ReactNode
  abertaInicialmente?: boolean
  children: ReactNode
}

/** Seção em acordeão: o cabeçalho abre e fecha o conteúdo com animação. */
export function Secao({ titulo, selo, abertaInicialmente = true, children }: SecaoProps) {
  const [aberta, setAberta] = useState(abertaInicialmente)
  const idDoConteudo = useId()

  return (
    <section className="rounded-xl border border-neutro-200 bg-bg-component">
      <CabecalhoDaSecao titulo={titulo} selo={selo} aberta={aberta} idDoConteudo={idDoConteudo} aoAlternar={() => setAberta(!aberta)} />
      <ConteudoDaSecao id={idDoConteudo} aberta={aberta}>
        {children}
      </ConteudoDaSecao>
    </section>
  )
}
