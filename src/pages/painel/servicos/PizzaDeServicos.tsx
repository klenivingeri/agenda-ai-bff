import { Trophy } from 'lucide-react'
import type { ServicoRankeadoDto } from '../../../../shared/contracts.ts'
import { Card } from '@/components/ui/Card.tsx'
import { fatiasDaPizza, gradienteDaPizza, type FatiaDaPizza } from '@/lib/estatisticasDeServicos.ts'

function Donut({ fatias, total }: { fatias: readonly FatiaDaPizza[]; total: number }) {
  return (
    <div className="relative h-44 w-44 flex-none">
      <div aria-hidden="true" className="h-full w-full rounded-full" style={{ background: gradienteDaPizza(fatias) }} />
      <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-bg-component">
        <span className="text-2xl font-extrabold text-text-default">{total}</span>
        <span className="px-2 text-center text-[0.6875rem] font-medium text-neutro-500">atendimentos</span>
      </div>
    </div>
  )
}

function LinhaDaLegenda({ fatia }: { fatia: FatiaDaPizza }) {
  return (
    <li className="flex items-center gap-3">
      <span aria-hidden="true" className="h-3 w-3 flex-none rounded-full" style={{ backgroundColor: fatia.cor }} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium text-text-default">{fatia.nome}</span>
      <span className="flex-none text-xs font-bold text-neutro-500">
        {fatia.quantidade}x · {Math.round(fatia.percentual)}%
      </span>
    </li>
  )
}

/** Destaque do serviço mais pedido. */
function Campeao({ servico }: { servico: ServicoRankeadoDto }) {
  return (
    <p className="mb-3 flex items-center gap-2 rounded-xl bg-brand-default/10 px-3 py-2 text-sm font-semibold text-brand-default">
      <Trophy aria-hidden="true" className="h-4 w-4 flex-none" />
      <span className="truncate">
        {servico.nome} é o mais pedido ({Math.round(servico.percentual)}%)
      </span>
    </p>
  )
}

interface PizzaDeServicosProps {
  ranking: readonly ServicoRankeadoDto[]
  total: number
}

/** Distribuição dos atendimentos por serviço: pizza com legenda. Os 5 mais pedidos têm cor; o resto vira "Outros". */
export function PizzaDeServicos({ ranking, total }: PizzaDeServicosProps) {
  const fatias = fatiasDaPizza(ranking)
  const campeao = ranking[0]

  return (
    <Card className="flex flex-col items-center gap-6 p-6 sm:flex-row">
      <Donut fatias={fatias} total={total} />
      <div className="w-full min-w-0 flex-1">
        {campeao && <Campeao servico={campeao} />}
        <ul className="space-y-2">
          {fatias.map((fatia) => (
            <LinhaDaLegenda key={fatia.chave} fatia={fatia} />
          ))}
        </ul>
      </div>
    </Card>
  )
}
