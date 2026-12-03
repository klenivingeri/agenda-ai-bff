import { cn } from '@/lib/cn.ts'
import { nomeCurtoDoDia } from '@/lib/dias.ts'

export interface DiaDaSemana {
  /** "AAAA-MM-DD" */
  data: string
  /** Bolinha no dia; o texto é o que o leitor de tela lê (ex.: "tem agendamento para confirmar"). */
  aviso?: string
}

interface DiasDaSemanaProps {
  dias: readonly DiaDaSemana[]
  ativo: string
  aoMudar: (data: string) => void
}

/** Sinal no canto do dia: laranja; no dia selecionado, que é da cor da marca, usa a cor do texto dela para continuar visível. */
function Bolinha({ aviso, selecionado }: { aviso: string; selecionado: boolean }) {
  return (
    <>
      <span aria-hidden="true" className={cn('absolute right-1.5 top-1.5 h-2 w-2 rounded-full', selecionado ? 'bg-brand-contrast' : 'bg-warning')} />
      <span className="sr-only"> ({aviso})</span>
    </>
  )
}

function BotaoDoDia({ dia, selecionado, aoClicar }: { dia: DiaDaSemana; selecionado: boolean; aoClicar: () => void }) {
  const cores = selecionado ? 'bg-brand-default text-brand-contrast' : 'bg-bg-component text-neutro-600 ring-1 ring-neutro-200 hover:bg-neutro-100'
  return (
    <button type="button" role="tab" aria-selected={selecionado} onClick={aoClicar} className={cn('relative flex min-h-14 min-w-0 flex-col items-center justify-center overflow-hidden rounded-lg px-0.5 py-1 leading-tight transition', cores)}>
      <span className="text-xs font-semibold sm:text-sm">{nomeCurtoDoDia(dia.data)}</span>
      <span className="text-xs">{dia.data.slice(8)}/{dia.data.slice(5, 7)}</span>
      {selecionado && <span aria-hidden="true" className="regua-do-tempo absolute inset-x-2 bottom-1 h-2 text-brand-contrast" />}
      {dia.aviso && <Bolinha aviso={dia.aviso} selecionado={selecionado} />}
    </button>
  )
}

/** Os dias numa linha só, todos dentro da largura da tela: o nome com 3 letras em cima e a data (dd/mm) embaixo, em letra menor. */
export function DiasDaSemana({ dias, ativo, aoMudar }: DiasDaSemanaProps) {
  return (
    <div role="tablist" aria-label="Dias da semana" className="grid grid-cols-7 gap-2">
      {dias.map((dia) => (
        <BotaoDoDia key={dia.data} dia={dia} selecionado={dia.data === ativo} aoClicar={() => aoMudar(dia.data)} />
      ))}
    </div>
  )
}
