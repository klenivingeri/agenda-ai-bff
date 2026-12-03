import { cn } from '@/lib/cn.ts'

export interface AbaDePilula {
  id: string
  rotulo: string
  /** Mostra uma bolinha na aba; o texto é o que o leitor de tela lê (ex.: "tem agendamento para confirmar"). */
  aviso?: string
}

interface PilulaProps {
  aba: AbaDePilula
  ativa: boolean
  aoClicar: () => void
}

/** Sinal no canto da aba: laranja (alerta); na aba ativa, que é da cor da marca, usa a cor do texto dela (preto sobre laranja) para continuar visível. */
function Bolinha({ aviso, ativa }: { aviso: string; ativa: boolean }) {
  return (
    <>
      <span aria-hidden="true" className={cn('absolute right-2 top-1.5 h-2 w-2 rounded-full', ativa ? 'bg-brand-contrast' : 'bg-warning')} />
      <span className="sr-only"> ({aviso})</span>
    </>
  )
}

function Pilula({ aba, ativa, aoClicar }: PilulaProps) {
  return (
    <button
      type="button"
      role="tab"
      id={`aba-${aba.id}`}
      aria-selected={ativa}
      onClick={aoClicar}
      className={cn(
        'relative min-h-9 flex-none rounded-full px-4 text-sm font-medium transition',
        ativa ? 'bg-brand-default text-brand-contrast' : 'bg-bg-component text-neutro-600 ring-1 ring-neutro-200',
      )}
    >
      {aba.rotulo}
      {aba.aviso && <Bolinha aviso={aba.aviso} ativa={ativa} />}
    </button>
  )
}

interface PillTabsProps {
  abas: readonly AbaDePilula[]
  ativa: string
  aoMudar: (id: string) => void
  /** Descrição da lista de abas para leitores de tela. */
  rotulo: string
}

/** Abas em pílulas, com rolagem horizontal quando não cabem na largura. */
export function PillTabs({ abas, ativa, aoMudar, rotulo }: PillTabsProps) {
  return (
    <div role="tablist" aria-label={rotulo} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
      {abas.map((aba) => (
        <Pilula key={aba.id} aba={aba} ativa={aba.id === ativa} aoClicar={() => aoMudar(aba.id)} />
      ))}
    </div>
  )
}
