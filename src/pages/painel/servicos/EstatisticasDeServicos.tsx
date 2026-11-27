import { BarChart3 } from 'lucide-react'
import type { EstatisticasDeServicosDto } from '../../../../shared/contracts.ts'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import type { VisaoDaFrequencia } from '@/lib/frequenciaDeServicos.ts'
import { buscarEstatisticasDeServicos } from '@/services/estatisticasService.ts'
import { useRecursoDoPainel } from '../useRecursoDoPainel.ts'
import { PainelDeEstatisticas } from './PainelDeEstatisticas.tsx'

interface EstatisticasDeServicosProps {
  /** De onde vêm os números: todos os atendimentos da barbearia (padrão) ou os de uma pessoa. Precisa de identidade estável. */
  buscar?: () => Promise<EstatisticasDeServicosDto>
  visoes?: readonly VisaoDaFrequencia[]
}

/** Análise dos serviços (docs/explore.md, 2.9): só atendimento concluído, todo o histórico (dia a dia nos últimos meses, depois por mês). */
export function EstatisticasDeServicos({ buscar = buscarEstatisticasDeServicos, visoes }: EstatisticasDeServicosProps) {
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscar)

  if (estado.situacao === 'erro') return <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />
  if (estado.situacao === 'carregando') {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Carregando as estatísticas">
        <Skeleton className="h-48" />
        <Skeleton className="h-40" />
        <Skeleton />
      </div>
    )
  }
  if (estado.dados.dias.length === 0 && estado.dados.meses.length === 0) {
    return <EmptyState icone={BarChart3} titulo="Ainda sem dados suficientes" descricao="Os atendimentos marcados como concluídos aparecem aqui, com o ranking e a frequência de cada serviço." />
  }
  return <PainelDeEstatisticas estatisticas={estado.dados} visoes={visoes} />
}
