import { diaDaSemana, somarDias } from '../../../../shared/calendario.ts'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { cn } from '@/lib/cn.ts'
import { descreverDiaCurto } from '@/lib/dias.ts'
import { ehCancelado, estaPendente } from './periodoDaAgenda.ts'

const SEMANA = [['D', 'Dom'], ['S', 'Seg'], ['T', 'Ter'], ['Q', 'Qua'], ['Q', 'Qui'], ['S', 'Sex'], ['S', 'Sáb']] as const

interface DiaDoCalendarioProps {
  data: string
  itens: readonly AgendamentoPainelDto[]
  ehHoje: boolean
  /** Depois do último dia que o site deixa agendar: o dia fica meio transparente. */
  alemDoPrazo: boolean
  aoEscolher: () => void
  /** Só para quem pode agendar pelo painel: dia sem ninguém vira botão que abre o formulário de agendar. */
  aoAgendar?: () => void
}

/** Dia sem agendamento: só o número, ou um botão que abre o "Agendar" quando `aoAgendar` existe. */
function DiaVazio({ data, ehHoje, esmaecido, aoAgendar }: { data: string; ehHoje: boolean; esmaecido: string | false; aoAgendar?: () => void }) {
  const classes = cn('flex h-12 items-center justify-center rounded-lg text-sm sm:h-16 sm:text-base', ehHoje ? 'font-bold text-brand-default' : 'text-neutro-500', esmaecido)
  if (!aoAgendar) return <span className={classes}>{Number(data.slice(8))}</span>
  return (
    <button type="button" onClick={aoAgendar} aria-label={`Agendar em ${descreverDiaCurto(data)}`} className={cn(classes, 'transition hover:bg-neutro-100')}>
      {Number(data.slice(8))}
    </button>
  )
}

/** Dia sem agendamento é só o número; com agendamento vira botão, com a contagem (sem os cancelados) e o destaque de pendência. */
function DiaDoCalendario({ data, itens, ehHoje, alemDoPrazo, aoEscolher, aoAgendar }: DiaDoCalendarioProps) {
  const numero = Number(data.slice(8))
  const agendados = itens.filter((item) => !ehCancelado(item)).length
  const cor = ehHoje ? 'text-brand-default' : 'text-text-default'
  const esmaecido = alemDoPrazo && 'opacity-50'
  if (itens.length === 0) return <DiaVazio data={data} ehHoje={ehHoje} esmaecido={esmaecido} aoAgendar={aoAgendar} />
  return (
    <button type="button" onClick={aoEscolher} aria-label={`${descreverDiaCurto(data)}: ${agendados} agendamento(s)`} className={cn('flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg bg-bg-component text-sm font-bold ring-1 sm:h-16 sm:text-base transition hover:shadow-md', itens.some(estaPendente) ? 'ring-2 ring-warning' : 'ring-neutro-300', cor, esmaecido)}>
      {numero}
      {agendados > 0 && <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-default px-1 text-xs leading-none font-bold text-brand-contrast">{agendados}</span>}
    </button>
  )
}

interface CalendarioDoMesProps {
  /** Primeiro dia do mês, "AAAA-MM-DD". */
  primeiroDia: string
  dias: number
  hoje: string
  /** Último dia que o site deixa o cliente agendar ("AAAA-MM-DD"); os dias depois dele ficam meio transparentes. */
  ultimoDiaAgendavel: string
  porDia: ReadonlyMap<string, readonly AgendamentoPainelDto[]>
  aoEscolher: (data: string) => void
  /** Quando existe, dia sem agendamento também é tocável e chama isto. */
  aoAgendar?: (data: string) => void
}

/** O mês em calendário (domingo a sábado): só os dias com agendamento são tocáveis. */
export function CalendarioDoMes({ primeiroDia, dias, hoje, ultimoDiaAgendavel, porDia, aoEscolher, aoAgendar }: CalendarioDoMesProps) {
  const datas = Array.from({ length: dias }, (_, i) => somarDias(primeiroDia, i))
  return (
    <div className="grid grid-cols-7 gap-2">
      {SEMANA.map(([letra, nome]) => (
        <span key={nome} className="pb-1 text-center text-xs font-semibold text-neutro-500" aria-label={nome}>
          <span aria-hidden="true" className="sm:hidden">{letra}</span>
          <span aria-hidden="true" className="hidden sm:inline">{nome}</span>
        </span>
      ))}
      {Array.from({ length: diaDaSemana(primeiroDia) }, (_, i) => (
        <span key={`vazio-${i}`} />
      ))}
      {datas.map((data) => (
        <DiaDoCalendario key={data} data={data} itens={porDia.get(data) ?? []} ehHoje={data === hoje} alemDoPrazo={data > ultimoDiaAgendavel} aoEscolher={() => aoEscolher(data)} aoAgendar={aoAgendar && (() => aoAgendar(data))} />
      ))}
    </div>
  )
}
