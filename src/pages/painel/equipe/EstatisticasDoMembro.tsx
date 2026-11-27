import { useCallback } from 'react'
import type { VisaoDaFrequencia } from '@/lib/frequenciaDeServicos.ts'
import { buscarEstatisticasDoMembro, buscarMinhasEstatisticas } from '@/services/estatisticasService.ts'
import { EstatisticasDeServicos } from '../servicos/EstatisticasDeServicos.tsx'

/** O dono confere o dia para saber o que pagar; semana e mês fecham o acerto. Não há ano: os resumos antigos não separam por barbeiro. */
const VISOES_DO_MEMBRO: readonly VisaoDaFrequencia[] = ['dia', 'semana', 'mes']

/** Atendimentos concluídos de um membro (`membroId`) ou, com `null`, de quem está logado. Use `key={membroId}` ao trocar de pessoa. */
export function EstatisticasDoMembro({ membroId }: { membroId: string | null }) {
  const buscar = useCallback(() => (membroId === null ? buscarMinhasEstatisticas() : buscarEstatisticasDoMembro(membroId)), [membroId])
  return <EstatisticasDeServicos buscar={buscar} visoes={VISOES_DO_MEMBRO} />
}
