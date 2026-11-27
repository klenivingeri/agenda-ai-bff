import { Medal } from 'lucide-react'
import type { ServicoRankeadoDto } from '../../../../shared/contracts.ts'
import { Card } from '@/components/ui/Card.tsx'
import { cn } from '@/lib/cn.ts'
import { corDaPosicao } from '@/lib/estatisticasDeServicos.ts'
import { formatarPreco } from '@/lib/formatacao.ts'

/** Valor em reais, ou a máscara enquanto o dono não pediu para ver (ícone do olho). */
export function valorOuMascara(valor: number, visivel: boolean): string {
  return visivel ? formatarPreco(valor) : 'R$ ••••'
}

/** Ouro, prata e bronze: as três primeiras posições. */
const COR_DA_MEDALHA = ['bg-amber-500', 'bg-neutro-400', 'bg-orange-700'] as const

function Posicao({ posicao }: { posicao: number }) {
  const cor = COR_DA_MEDALHA[posicao - 1]
  return (
    <span className={cn('flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-bold', cor ? `${cor} text-white` : 'bg-neutro-200 text-neutro-500')}>
      {cor ? <Medal aria-label={`${posicao}º lugar`} className="h-4 w-4" /> : posicao}
    </span>
  )
}

interface LinhaDoRankingProps {
  servico: ServicoRankeadoDto
  posicao: number
  maisPedido: number
  valorVisivel: boolean
}

function LinhaDoRanking({ servico, posicao, maisPedido, valorVisivel }: LinhaDoRankingProps) {
  return (
    <li>
      <Card className="flex items-center gap-3 p-3">
        <Posicao posicao={posicao} />
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="truncate text-sm font-bold text-text-default">{servico.nome}</span>
            <span className="flex-none text-xs font-bold text-neutro-500">{servico.quantidade}x</span>
          </div>
          <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-neutro-200">
            <div className="h-full rounded-full" style={{ width: `${(servico.quantidade / maisPedido) * 100}%`, backgroundColor: corDaPosicao(posicao - 1) }} />
          </div>
          <p className="mt-1 text-xs text-neutro-500">{valorOuMascara(servico.receita, valorVisivel)} no período</p>
        </div>
      </Card>
    </li>
  )
}

/** Serviços do mais pedido ao menos pedido; a barra é relativa ao primeiro e abaixo vai a receita de cada um. */
export function RankingDeServicos({ ranking, valorVisivel }: { ranking: readonly ServicoRankeadoDto[]; valorVisivel: boolean }) {
  const maisPedido = ranking[0]?.quantidade ?? 1
  return (
    <ol className="space-y-2">
      {ranking.map((servico, indice) => (
        <LinhaDoRanking key={servico.servicoId} servico={servico} posicao={indice + 1} maisPedido={maisPedido} valorVisivel={valorVisivel} />
      ))}
    </ol>
  )
}
