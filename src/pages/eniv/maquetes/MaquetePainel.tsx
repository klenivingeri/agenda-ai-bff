import { CalendarDays, ListChecks, Settings, Users } from 'lucide-react'
import { cn } from '@/lib/cn.ts'

/** Maquete do painel de controle do negócio. Nomes e números são de exemplo. */

const MENU = [
  { icone: CalendarDays, rotulo: 'Agenda', ativo: true },
  { icone: Users, rotulo: 'Clientes', ativo: false },
  { icone: ListChecks, rotulo: 'Serviços', ativo: false },
  { icone: Users, rotulo: 'Equipe', ativo: false },
  { icone: Settings, rotulo: 'Configuração', ativo: false },
] as const

const NUMEROS = [['Hoje', '8'], ['Pendentes', '2'], ['Na semana', '41']] as const

const AGENDAMENTOS = [
  { hora: '09:00', nome: 'Rafael', servico: 'Corte de cabelo', status: 'Confirmado' },
  { hora: '10:30', nome: 'Marcos', servico: 'Consulta', status: 'Pendente' },
  { hora: '11:15', nome: 'Diego', servico: 'Massagem relaxante', status: 'Confirmado' },
  { hora: '14:00', nome: 'Pedro', servico: 'Manicure', status: 'Confirmado' },
] as const

function ItemDoMenu({ icone: Icone, rotulo, ativo }: (typeof MENU)[number]) {
  return (
    <li className={cn('flex items-center gap-2 rounded-lg px-2.5 py-2 text-[0.6875rem] font-semibold', ativo ? 'bg-teal-500 text-neutral-950' : 'text-neutral-400')}>
      <Icone aria-hidden="true" className="h-3.5 w-3.5" />{rotulo}
    </li>
  )
}

function Numero({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="rounded-xl bg-white/[0.06] px-3 py-2 ring-1 ring-white/10">
      <p className="text-[0.625rem] text-neutral-400">{rotulo}</p>
      <p className="text-lg font-extrabold text-white">{valor}</p>
    </div>
  )
}

function Linha({ hora, nome, servico, status }: (typeof AGENDAMENTOS)[number]) {
  const pendente = status === 'Pendente'
  return (
    <li className={cn('flex items-center gap-3 rounded-xl bg-white/[0.06] px-3 py-2 ring-1', pendente ? 'ring-emerald-400/60' : 'ring-white/10')}>
      <span className="w-10 text-[0.6875rem] font-bold text-neutral-300">{hora}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-bold text-white">{nome}</span>
        <span className="block truncate text-[0.625rem] text-neutral-400">{servico}</span>
      </span>
      <span className={cn('rounded-full px-2 py-0.5 text-[0.625rem] font-semibold', pendente ? 'bg-emerald-400/15 text-emerald-300' : 'bg-emerald-400/15 text-emerald-300')}>{status}</span>
    </li>
  )
}

function Janela({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl shadow-black/60 ring-1 ring-white/15">
      <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3" aria-hidden="true">
        <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" /><span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
      </div>
      <div className="flex min-h-[19rem]">{children}</div>
    </div>
  )
}

export function MaquetePainel({ className }: { className?: string }) {
  return (
    <div className={className} role="img" aria-label="Exemplo do painel de controle: agenda do dia com números e agendamentos">
      <Janela>
        <ul className="hidden w-36 flex-none space-y-1 border-r border-white/10 p-3 sm:block">{MENU.map((item) => <ItemDoMenu key={item.rotulo} {...item} />)}</ul>
        <div className="min-w-0 flex-1 space-y-3 p-4">
          <div className="grid grid-cols-3 gap-2">{NUMEROS.map(([rotulo, valor]) => <Numero key={rotulo} rotulo={rotulo} valor={valor} />)}</div>
          <ul className="space-y-2">{AGENDAMENTOS.map((item) => <Linha key={item.hora} {...item} />)}</ul>
        </div>
      </Janela>
    </div>
  )
}
