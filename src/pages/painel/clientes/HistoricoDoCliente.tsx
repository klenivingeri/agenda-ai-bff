import { useMemo } from 'react'
import type { AgendamentoDoClienteDto } from '../../../../shared/clientes.ts'
import type { StatusAgendamento } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Secao } from '@/components/ui/Secao.tsx'
import { descreverDiaEHora } from '@/lib/dias.ts'
import { mesesDoPeriodo } from '@/lib/frequencia.ts'
import type { MesDoHistorico } from '@/lib/historicoPorMes.ts'
import { APRESENTACAO_DO_STATUS } from '@/pages/cliente/agendamento/statusDoAgendamento.ts'

/** Rótulos curtos para caber ao lado da data; a cor do selo é a mesma usada no resto do app. */
const ROTULO_CURTO: Record<StatusAgendamento, string> = {
  AWAITING_CONTACT: 'Aguardando confirmação',
  PENDING_APPROVAL: 'Aguardando confirmação',
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
  NO_SHOW: 'Faltou',
}

function LinhaDoAgendamento({ agendamento, fuso }: { agendamento: AgendamentoDoClienteDto; fuso: string }) {
  return (
    <li className="flex items-center justify-between gap-2 py-0.5">
      <span className="text-sm text-neutro-600">{descreverDiaEHora(agendamento.inicio, fuso)}</span>
      <Badge variante={APRESENTACAO_DO_STATUS[agendamento.status].variante}>{ROTULO_CURTO[agendamento.status]}</Badge>
    </li>
  )
}

function BlocoDoMes({ mes, fuso }: { mes: MesDoHistorico<AgendamentoDoClienteDto>; fuso: string }) {
  return (
    <section aria-label={mes.rotulo} className="py-2">
      <h4 className="text-sm font-semibold capitalize text-text-default">{mes.rotulo}</h4>
      {mes.itens.length === 0 && <p className="text-xs text-neutro-500">sem agendamentos</p>}
      <ul>
        {mes.itens.map((agendamento) => (
          <LinhaDoAgendamento key={agendamento.inicio} agendamento={agendamento} fuso={fuso} />
        ))}
      </ul>
    </section>
  )
}

interface HistoricoDoClienteProps {
  /** Hoje, "AAAA-MM-DD" no fuso da barbearia: o mês de hoje é o mais recente dos 6 mostrados. */
  hoje: string
  fuso: string
  agendamentos: readonly AgendamentoDoClienteDto[]
}

/** Histórico do cliente num acordeão fechado: ao tocar no título, mostra os agendamentos por mês (últimos 6, mais os futuros) com dia, dia da semana, hora e status. */
export function HistoricoDoCliente({ hoje, fuso, agendamentos }: HistoricoDoClienteProps) {
  const meses = useMemo(() => mesesDoPeriodo(hoje, agendamentos, fuso), [hoje, agendamentos, fuso])

  return (
    <Secao titulo="Histórico" abertaInicialmente={false} selo={<Badge>{agendamentos.length}</Badge>}>
      <div className="max-h-72 divide-y divide-neutro-200 overflow-y-auto">
        {meses.map((mes) => (
          <BlocoDoMes key={mes.chave} mes={mes} fuso={fuso} />
        ))}
      </div>
    </Secao>
  )
}
