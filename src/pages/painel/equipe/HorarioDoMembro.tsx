import { useState } from 'react'
import type { FuncionamentoDiaDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { DIAS_DA_SEMANA, type CamposDoDia } from './camposDoMembro.ts'
import { HorariosSemanais } from './HorariosSemanais.tsx'

function resumoDoDia(dia: CamposDoDia): string {
  if (!dia.trabalha) return 'folga'
  const almoco = dia.almoca ? ` · almoço ${dia.almocoInicio}-${dia.almocoFim}` : ''
  return `${dia.inicio}-${dia.fim}${almoco}`
}

function ResumoDosHorarios({ dias }: { dias: readonly CamposDoDia[] }) {
  return (
    <ul className="space-y-1 text-sm text-neutro-600" aria-label="Resumo do horário semanal">
      {dias.map((dia, indice) => (
        <li key={DIAS_DA_SEMANA[indice]}>
          <span className="font-medium text-text-default">{DIAS_DA_SEMANA[indice]}:</span> {resumoDoDia(dia)}
        </li>
      ))}
    </ul>
  )
}

interface HorarioDoMembroProps {
  dias: readonly CamposDoDia[]
  funcionamento: readonly FuncionamentoDiaDto[]
  aoMudarDia: (diaSemana: number, parcial: Partial<CamposDoDia>) => void
}

/** Horário fechado em resumo (membro novo já segue a barbearia); "Editar horário" abre entrada, saída e almoço, sempre dentro do funcionamento. */
export function HorarioDoMembro({ dias, funcionamento, aoMudarDia }: HorarioDoMembroProps) {
  const [editando, definirEditando] = useState(false)
  return (
    <div className="space-y-3">
      {editando ? <HorariosSemanais dias={dias} funcionamento={funcionamento} aoMudarDia={aoMudarDia} /> : <ResumoDosHorarios dias={dias} />}
      <Button type="button" variante="secundario" aria-expanded={editando} onClick={() => definirEditando(!editando)}>
        {editando ? 'Concluir edição' : 'Editar horário'}
      </Button>
    </div>
  )
}
