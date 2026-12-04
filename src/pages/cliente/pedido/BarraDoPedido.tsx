import type { ReactNode } from 'react'
import { BarraDeAcao } from '@/components/ui/BarraDeAcao.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { descreverQuantidade } from '@/lib/pedido/apresentacao.ts'
import type { TotalDoPedido } from '@/lib/pedido/calculo.ts'

interface BarraDoPedidoProps {
  total: TotalDoPedido
  acao: ReactNode
}

/** Barra fixa do celular e do tablet: total ao vivo e o botão da próxima etapa. No computador o resumo ao lado a substitui. */
export function BarraDoPedido({ total, acao }: BarraDoPedidoProps) {
  return (
    <BarraDeAcao className="animate-sheet-up lg:hidden">
      <div aria-live="polite" className="min-w-0">
        <p className="text-lg font-bold text-text-default">{formatarPreco(total.preco)}</p>
        <p className="truncate text-xs text-neutro-500">
          {descreverQuantidade(total.quantidade)} · {formatarDuracao(total.duracaoMin)}
        </p>
      </div>
      {acao}
    </BarraDeAcao>
  )
}
