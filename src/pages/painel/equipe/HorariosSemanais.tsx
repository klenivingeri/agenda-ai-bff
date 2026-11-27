import type { FuncionamentoDiaDto, IntervaloDoDiaDto } from '../../../../shared/contracts.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { DIAS_DA_SEMANA, type CamposDoDia } from './camposDoMembro.ts'

interface LinhaDoDiaProps {
  nome: string
  dia: CamposDoDia
  /** Horário da barbearia neste dia (`null` = fechada): o expediente do barbeiro não passa dele. */
  funcionamento: IntervaloDoDiaDto | null
  aoMudar: (parcial: Partial<CamposDoDia>) => void
}

function AlmocoDoDia({ nome, dia, aoMudar }: LinhaDoDiaProps) {
  return (
    <div className="space-y-2">
      <Interruptor rotulo="Pausa de almoço" marcado={dia.almoca} aoMudar={(almoca) => aoMudar({ almoca })} />
      {dia.almoca && (
        <div className="grid grid-cols-2 gap-3">
          <CampoDeTexto rotulo={`${nome}: almoço de`} type="time" value={dia.almocoInicio} onChange={(e) => aoMudar({ almocoInicio: e.target.value })} />
          <CampoDeTexto rotulo={`${nome}: almoço até`} type="time" value={dia.almocoFim} onChange={(e) => aoMudar({ almocoFim: e.target.value })} />
        </div>
      )}
    </div>
  )
}

function ExpedienteDoDia({ nome, dia, funcionamento, aoMudar }: LinhaDoDiaProps) {
  if (!dia.trabalha) return null
  const limites = { min: funcionamento?.inicio, max: funcionamento?.fim }
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <CampoDeTexto rotulo={`${nome}: entrada`} type="time" {...limites} value={dia.inicio} onChange={(e) => aoMudar({ inicio: e.target.value })} />
        <CampoDeTexto rotulo={`${nome}: saída`} type="time" {...limites} value={dia.fim} onChange={(e) => aoMudar({ fim: e.target.value })} />
      </div>
      <AlmocoDoDia nome={nome} dia={dia} funcionamento={funcionamento} aoMudar={aoMudar} />
    </>
  )
}

function LinhaDoDia(props: LinhaDoDiaProps) {
  if (!props.funcionamento && !props.dia.trabalha) {
    return <li className="rounded-lg ring-1 ring-neutro-200 p-3 text-sm text-neutro-500">{props.nome}: barbearia fechada</li>
  }
  return (
    <li className="space-y-2 rounded-lg ring-1 ring-neutro-200 p-3">
      <Interruptor rotulo={props.nome} marcado={props.dia.trabalha} aoMudar={(trabalha) => props.aoMudar({ trabalha })} />
      <ExpedienteDoDia {...props} />
    </li>
  )
}

interface HorariosSemanaisProps {
  dias: readonly CamposDoDia[]
  funcionamento: readonly FuncionamentoDiaDto[]
  aoMudarDia: (diaSemana: number, parcial: Partial<CamposDoDia>) => void
}

/** Expediente e almoço de cada dia da semana (docs/explore.md, 2.4). Dia desligado é folga fixa. */
export function HorariosSemanais({ dias, funcionamento, aoMudarDia }: HorariosSemanaisProps) {
  return (
    <ul className="space-y-2" aria-label="Horário semanal">
      {dias.map((dia, indice) => (
        <LinhaDoDia
          key={DIAS_DA_SEMANA[indice]}
          nome={DIAS_DA_SEMANA[indice] ?? ''}
          dia={dia}
          funcionamento={funcionamento.find((aberto) => aberto.diaSemana === indice)?.expediente ?? null}
          aoMudar={(parcial) => aoMudarDia(indice, parcial)}
        />
      ))}
    </ul>
  )
}
