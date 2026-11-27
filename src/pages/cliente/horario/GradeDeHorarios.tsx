import type { HorarioLivreDto } from '../../../../shared/contracts.ts'
import { cn } from '@/lib/cn.ts'

interface GradeDeHorariosProps {
  horarios: HorarioLivreDto[]
  /** `inicio` do horário já tocado, para destacá-lo ao voltar a esta tela. */
  escolhido: string | null
  aoEscolher: (horario: HorarioLivreDto) => void
}

interface BotaoDeHorarioProps {
  horario: HorarioLivreDto
  selecionado: boolean
  aoEscolher: () => void
}

function BotaoDeHorario({ horario, selecionado, aoEscolher }: BotaoDeHorarioProps) {
  return (
    <button
      type="button"
      aria-pressed={selecionado}
      onClick={aoEscolher}
      className={cn(
        'min-h-11 w-full rounded-lg text-sm font-medium ring-1 transition',
        selecionado ? 'bg-brand-default text-brand-contrast ring-transparent' : 'bg-bg-component text-text-default ring-neutro-300 hover:ring-brand-default',
      )}
    >
      {horario.hora}
    </button>
  )
}

/** Os inícios livres do dia. Alvo de toque de 44 px; o dia só mostra horários em que tudo o que foi pedido cabe. */
export function GradeDeHorarios({ horarios, escolhido, aoEscolher }: GradeDeHorariosProps) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
      {horarios.map((horario) => (
        <li key={horario.inicio}>
          <BotaoDeHorario horario={horario} selecionado={horario.inicio === escolhido} aoEscolher={() => aoEscolher(horario)} />
        </li>
      ))}
    </ul>
  )
}
