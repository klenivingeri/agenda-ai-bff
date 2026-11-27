import { createContext, useContext } from 'react'
import type { TotalDoPedido } from '@/lib/pedido/calculo.ts'
import type { RascunhoDoPedido, ServicosPorId } from '@/lib/pedido/tipos.ts'

export interface PedidoEmAndamento {
  rascunho: RascunhoDoPedido
  servicos: ServicosPorId
  total: TotalDoPedido
  /** Aplica uma das funções de `lib/pedido/edicao.ts` ao rascunho, que fica só na memória da página. */
  alterar: (mudanca: (atual: RascunhoDoPedido) => RascunhoDoPedido) => void
}

export const ContextoPedido = createContext<PedidoEmAndamento | null>(null)

/** O pedido em andamento, compartilhado por Home, Horário e Finalizar. Vem do `PedidoProvider`. */
export function usePedido(): PedidoEmAndamento {
  const pedido = useContext(ContextoPedido)
  if (!pedido) throw new Error('usePedido precisa estar dentro de <PedidoProvider>, mas não há provider acima deste componente.')
  return pedido
}
