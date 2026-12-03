import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { cn } from '@/lib/cn.ts'
import { horaNoFuso } from '@/lib/dias.ts'
import { APRESENTACAO_DO_STATUS } from '@/pages/cliente/agendamento/statusDoAgendamento.ts'
import { ehCancelado, estaPendente } from './periodoDaAgenda.ts'

interface ItemDaAgendaProps {
  agendamento: AgendamentoPainelDto
  fuso: string
  /** Mostra o nome do barbeiro (some nas colunas do Dia, onde o título da coluna já diz). */
  mostrarBarbeiro: boolean
  aoAbrir: () => void
}

function ResumoDoItem({ agendamento, mostrarBarbeiro }: Pick<ItemDaAgendaProps, 'agendamento' | 'mostrarBarbeiro'>) {
  const servicos = agendamento.blocos.flatMap((bloco) => bloco.servicos.map((servico) => servico.nome)).join(', ')
  const barbeiro = agendamento.blocos[0]?.barbeiroNome

  return (
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="truncate text-sm font-bold text-text-default">{agendamento.cliente.nome}</span>
      <span className="truncate text-xs text-neutro-500">{mostrarBarbeiro && barbeiro ? `${barbeiro} · ` : ''}{servicos}</span>
    </span>
  )
}

/** Meia-lua que fura a borda do item na linha tracejada: o item vira um canhoto de senha de atendimento. */
function Picote({ posicao }: { posicao: string }) {
  return <span aria-hidden="true" className={cn('absolute -right-[7px] h-3 w-3 rounded-full bg-background ring-1 ring-neutro-200', posicao)} />
}

/** Início em destaque e o fim embaixo, em tom discreto. */
function HorarioDoItem({ agendamento, fuso }: Pick<ItemDaAgendaProps, 'agendamento' | 'fuso'>) {
  return (
    <span className="relative -my-2.5 flex w-14 flex-none flex-col justify-center self-stretch py-2.5 border-r-2 border-dashed border-neutro-200 pr-3">
      <Picote posicao="-top-1.5" />
      <Picote posicao="-bottom-1.5" />
      <span className="text-base font-extrabold text-text-default">{horaNoFuso(agendamento.inicio, fuso)}</span>
      <span className="text-xs text-neutro-500">{horaNoFuso(agendamento.fim, fuso)}</span>
    </span>
  )
}

/** Uma linha da agenda: horário, cliente com os serviços e o status à direita. Pendência ganha borda de aviso. */
export function ItemDaAgenda({ agendamento, fuso, mostrarBarbeiro, aoAbrir }: ItemDaAgendaProps) {
  const { rotulo, variante } = APRESENTACAO_DO_STATUS[agendamento.status]
  const destaque = ehCancelado(agendamento) ? 'ring-1 ring-danger' : estaPendente(agendamento) ? 'ring-1 ring-warning' : 'ring-neutro-200'

  return (
    <button type="button" onClick={aoAbrir} className={cn('relative flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-lg bg-bg-component px-3 py-2.5 text-left ring-1 transition hover:shadow-md active:bg-neutro-100', destaque, ehCancelado(agendamento) && 'opacity-70')}>
      <HorarioDoItem agendamento={agendamento} fuso={fuso} />
      <ResumoDoItem agendamento={agendamento} mostrarBarbeiro={mostrarBarbeiro} />
      <Badge variante={variante} className="flex-none text-xs">{rotulo}</Badge>
    </button>
  )
}
