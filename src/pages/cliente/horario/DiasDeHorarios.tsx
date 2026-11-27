import { useState } from 'react'
import type { BarbeiroPublicoDto, DiaDeHorariosDto, HorarioLivreDto } from '../../../../shared/contracts.ts'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import { rotuloDoDia } from '@/lib/dias.ts'
import { diaFechado, proximoDiaComVaga, semanaSemVagas } from '@/lib/horarios.ts'
import { GradeDeHorarios } from './GradeDeHorarios.tsx'
import { DiaSemHorarios, SemanaSemHorarios } from './SemHorarios.tsx'

interface DiasDeHorariosProps {
  dias: DiaDeHorariosDto[]
  barbeiros: BarbeiroPublicoDto[]
  barbeiroId: string | null
  /** `inicio` do horário já tocado. */
  escolhido: string | null
  whatsapp: string
  aoEscolher: (horario: HorarioLivreDto) => void
}

function atalhoDoProximoDia(dias: DiaDeHorariosDto[], indice: number, irPara: (data: string) => void) {
  const proximo = proximoDiaComVaga(dias, indice)
  const dia = proximo === null ? undefined : dias[proximo]
  if (proximo === null || !dia) return null
  return { rotulo: rotuloDoDia(dia.data, proximo), aoIr: () => irPara(dia.data) }
}

/** Uma aba por dia que a barbearia oferece (Hoje e os seguintes) e, embaixo, os horários do dia aberto. */
export function DiasDeHorarios({ dias, barbeiros, barbeiroId, escolhido, whatsapp, aoEscolher }: DiasDeHorariosProps) {
  const [dataAtiva, definirDataAtiva] = useState<string | null>(null)
  if (semanaSemVagas(dias)) return <SemanaSemHorarios whatsapp={whatsapp} />

  const indice = Math.max(0, dias.findIndex((dia) => dia.data === dataAtiva))
  const dia = dias[indice]
  const proximoDia = atalhoDoProximoDia(dias, indice, definirDataAtiva)

  return (
    <div className="space-y-4">
      <PillTabs abas={dias.map((item, i) => ({ id: item.data, rotulo: rotuloDoDia(item.data, i) }))} ativa={dia?.data ?? ''} aoMudar={definirDataAtiva} rotulo="Dias" />
      {dia && dia.horarios.length > 0 ? (
        <GradeDeHorarios horarios={dia.horarios} escolhido={escolhido} aoEscolher={aoEscolher} />
      ) : (
        <DiaSemHorarios fechado={dia ? diaFechado(dia.data, barbeiros, barbeiroId) : false} proximoDia={proximoDia} />
      )}
    </div>
  )
}
