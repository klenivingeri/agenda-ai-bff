import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import { descreverDiaCurto, descreverMes } from '@/lib/dias.ts'
import type { BarbeiroDaAgenda, VisaoDaAgenda } from './periodoDaAgenda.ts'

const VISOES = [
  { id: 'dia', rotulo: 'Dia' },
  { id: 'semana', rotulo: 'Semana' },
  { id: 'mes', rotulo: 'Mês' },
] as const

interface SeletorDeVisaoProps {
  visao: VisaoDaAgenda
  aoMudar: (visao: VisaoDaAgenda) => void
  /** Abas com agendamento para confirmar ganham a bolinha. */
  avisos: Record<VisaoDaAgenda, boolean>
}

/** Dia, Semana e Mês; fica ao lado do título da agenda. */
export function SeletorDeVisao({ visao, aoMudar, avisos }: SeletorDeVisaoProps) {
  const abas = VISOES.map((aba) => ({ ...aba, aviso: avisos[aba.id] ? 'tem agendamento para confirmar' : undefined }))
  return <PillTabs abas={abas} ativa={visao} aoMudar={(id) => aoMudar(id as VisaoDaAgenda)} rotulo="Visão da agenda" />
}

interface BarraDaAgendaProps {
  visao: VisaoDaAgenda
  data: string
  aoAndar: (sentido: -1 | 1) => void
  aoIrParaHoje: () => void
  barbeiros: BarbeiroDaAgenda[]
  barbeiroId: string | null
  aoMudarBarbeiro: (id: string | null) => void
}

const TODOS = 'todos'

/** Setas e data (ou mês) do período; o botão volta para hoje. */
function NavegacaoDeDias({ visao, data, aoAndar, aoIrParaHoje }: Pick<BarraDaAgendaProps, 'visao' | 'data' | 'aoAndar' | 'aoIrParaHoje'>) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variante="fantasma" tamanho="icone" aria-label="Anterior" onClick={() => aoAndar(-1)}><ChevronLeft aria-hidden="true" className="h-5 w-5" /></Button>
      <button type="button" onClick={aoIrParaHoje} title="Ir para hoje" className="min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold first-letter:uppercase text-text-default hover:bg-neutro-100">
        {visao === 'mes' ? descreverMes(data) : descreverDiaCurto(data)}
      </button>
      <Button variante="fantasma" tamanho="icone" aria-label="Próximo" onClick={() => aoAndar(1)}><ChevronRight aria-hidden="true" className="h-5 w-5" /></Button>
    </div>
  )
}

/** Navegação entre meses (só na visão Mês; Dia fica em hoje e Semana mostra os dias em abas) e filtro de barbeiro (só aparece com mais de um). */
export function BarraDaAgenda({ visao, data, aoAndar, aoIrParaHoje, barbeiros, barbeiroId, aoMudarBarbeiro }: BarraDaAgendaProps) {
  const abasDeBarbeiro = [{ id: TODOS, rotulo: 'Todos' }, ...barbeiros.map((barbeiro) => ({ id: barbeiro.id, rotulo: barbeiro.nome }))]

  return (
    <div className="space-y-2">
      {visao === 'mes' && <NavegacaoDeDias visao={visao} data={data} aoAndar={aoAndar} aoIrParaHoje={aoIrParaHoje} />}
      {barbeiros.length > 1 && <PillTabs abas={abasDeBarbeiro} ativa={barbeiroId ?? TODOS} aoMudar={(id) => aoMudarBarbeiro(id === TODOS ? null : id)} rotulo="Barbeiro" />}
    </div>
  )
}
