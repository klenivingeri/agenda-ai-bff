import { Check, Plus } from 'lucide-react'
import { cn } from '@/lib/cn.ts'

/** Maquetes do site que o cliente do negócio usa. Dados de exemplo (nenhum cliente real) e desenhadas em código, nítidas em qualquer tamanho. */

const SERVICOS = [
  { nome: 'Corte de cabelo', detalhe: '40 min · R$ 45,00', escolhido: true },
  { nome: 'Manicure', detalhe: '50 min · R$ 40,00', escolhido: true },
  { nome: 'Massagem relaxante', detalhe: '60 min · R$ 120,00', escolhido: false },
] as const

const HORARIOS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00'] as const
const HORARIO_ESCOLHIDO = '10:30'
const DIAS = [['Seg', '12'], ['Ter', '13'], ['Qua', '14'], ['Qui', '15']] as const

function Moldura({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('w-[15.5rem] rounded-[2.4rem] bg-neutral-800 p-2 shadow-2xl shadow-black/60 ring-1 ring-white/15', className)}>
      <div className="h-[26rem] overflow-hidden rounded-[2rem] bg-neutral-950 ring-1 ring-white/5">{children}</div>
    </div>
  )
}

function Topo({ titulo }: { titulo: string }) {
  return (
    <div className="flex items-center gap-2.5 px-4 pb-3 pt-6">
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-sm font-extrabold text-neutral-950">N</span>
      <span className="text-sm font-bold text-white">{titulo}</span>
    </div>
  )
}

function CartaoDeServico({ nome, detalhe, escolhido }: (typeof SERVICOS)[number]) {
  return (
    <li className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
      <div className="min-w-0">
        <p className="truncate text-xs font-bold text-white">{nome}</p>
        <p className="text-[0.625rem] text-neutral-400">{detalhe}</p>
      </div>
      <span className={cn('flex h-7 w-7 flex-none items-center justify-center rounded-lg', escolhido ? 'bg-orange-500 text-neutral-950' : 'bg-white text-neutral-950')}>
        {escolhido ? <Check aria-hidden="true" className="h-4 w-4" /> : <Plus aria-hidden="true" className="h-4 w-4" />}
      </span>
    </li>
  )
}

function TelaDeServicos() {
  return (
    <>
      <Topo titulo="Seu Negócio" />
      <div className="flex gap-1.5 px-4 pb-3 text-[0.625rem] font-semibold">
        <span className="rounded-full bg-white px-3 py-1 text-neutral-950">Beleza</span>
        <span className="rounded-full bg-white/10 px-3 py-1 text-neutral-300">Saúde</span>
        <span className="rounded-full bg-white/10 px-3 py-1 text-neutral-300">Combos</span>
      </div>
      <ul className="space-y-2 px-4">{SERVICOS.map((servico) => <CartaoDeServico key={servico.nome} {...servico} />)}</ul>
      <div className="mx-4 mt-4 rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
        <div className="flex justify-between text-xs font-bold text-white"><span>1h30</span><span>R$ 85,00</span></div>
        <p className="mt-2 rounded-lg bg-orange-500 py-2 text-center text-xs font-bold text-neutral-950">Escolher horário</p>
      </div>
    </>
  )
}

function Dia({ semana, numero, ativo }: { semana: string; numero: string; ativo: boolean }) {
  return (
    <span className={cn('flex w-11 flex-col items-center rounded-xl py-1.5 text-[0.625rem] font-semibold', ativo ? 'bg-orange-500 text-neutral-950' : 'bg-white/10 text-neutral-300')}>
      {semana}<span className="text-sm font-extrabold">{numero}</span>
    </span>
  )
}

function TelaDeHorarios() {
  return (
    <>
      <Topo titulo="Escolha o horário" />
      <div className="flex gap-1.5 px-4 pb-4">{DIAS.map(([semana, numero], i) => <Dia key={semana} semana={semana} numero={numero} ativo={i === 1} />)}</div>
      <div className="grid grid-cols-3 gap-2 px-4">
        {HORARIOS.map((hora) => (
          <span key={hora} className={cn('rounded-lg py-2 text-center text-xs font-bold', hora === HORARIO_ESCOLHIDO ? 'bg-orange-500 text-neutral-950' : 'bg-white/10 text-white')}>{hora}</span>
        ))}
      </div>
      <div className="mx-4 mt-4 rounded-xl bg-white/[0.06] p-3 ring-1 ring-white/10">
        <p className="text-[0.625rem] text-neutral-400">Seu agendamento</p>
        <p className="text-xs font-bold text-white">Corte de cabelo + Manicure</p>
        <p className="text-[0.625rem] text-neutral-400">Ter, 13 · 10:30 · 1h30 · R$ 85,00</p>
      </div>
      <p className="mx-4 mt-3 rounded-xl bg-white py-2.5 text-center text-xs font-bold text-neutral-950">Confirmar agendamento</p>
    </>
  )
}

export function MaqueteCelular({ tela, className }: { tela: 'servicos' | 'horarios'; className?: string }) {
  return <Moldura className={className}>{tela === 'servicos' ? <TelaDeServicos /> : <TelaDeHorarios />}</Moldura>
}
