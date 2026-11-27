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
    <>
      <span className="truncate text-sm font-medium text-text-default">{agendamento.cliente.nome}</span>
      <span className="truncate text-xs text-neutro-500">{mostrarBarbeiro && barbeiro ? `${barbeiro} · ` : ''}{servicos}</span>
    </>
  )
}

/** Uma linha da agenda: horário, cliente, serviços e status. Pendência ganha destaque laranja. */
export function ItemDaAgenda({ agendamento, fuso, mostrarBarbeiro, aoAbrir }: ItemDaAgendaProps) {
  const { rotulo, variante } = APRESENTACAO_DO_STATUS[agendamento.status]
  const destaque = ehCancelado(agendamento) ? 'ring-1 ring-danger' : estaPendente(agendamento) ? 'ring-1 ring-warning' : 'ring-neutro-200'

  return (
    <button type="button" onClick={aoAbrir} className={cn('flex min-h-11 w-full flex-col gap-1 rounded-xl bg-bg-component p-3 text-left ring-1 transition hover:bg-neutro-100', destaque, ehCancelado(agendamento) && 'opacity-70')}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-text-default">{horaNoFuso(agendamento.inicio, fuso)}–{horaNoFuso(agendamento.fim, fuso)}</span>
        <Badge variante={variante} className="text-[11px]">{rotulo}</Badge>
      </span>
      <ResumoDoItem agendamento={agendamento} mostrarBarbeiro={mostrarBarbeiro} />
    </button>
  )
}
