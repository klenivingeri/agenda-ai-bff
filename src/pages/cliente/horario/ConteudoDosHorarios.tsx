import type { HorariosLivresDto } from '../../../../shared/contracts.ts'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import type { EstadoDoRecurso } from '@/hooks/useRecurso.ts'
import { DiasDeHorarios } from './DiasDeHorarios.tsx'

type PropsDosDias = Omit<React.ComponentProps<typeof DiasDeHorarios>, 'dias'>

interface ConteudoDosHorariosProps extends PropsDosDias {
  estado: EstadoDoRecurso<HorariosLivresDto>
  aoTentarDeNovo: () => void
}

function EsqueletoDosHorarios() {
  return (
    <div aria-busy="true" aria-label="Carregando os horários" className="space-y-4">
      <Skeleton className="h-11" />
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton key={i} className="h-11" />
        ))}
      </div>
    </div>
  )
}

/** Carregando, erro com "Tentar de novo" ou os dias com horários. */
export function ConteudoDosHorarios({ estado, aoTentarDeNovo, ...resto }: ConteudoDosHorariosProps) {
  if (estado.situacao === 'carregando') return <EsqueletoDosHorarios />
  if (estado.situacao === 'erro') return <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={aoTentarDeNovo} />
  return <DiasDeHorarios dias={estado.dados.dias} {...resto} />
}
