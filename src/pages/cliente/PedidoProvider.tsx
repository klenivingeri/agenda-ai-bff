import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { calcularPedido, indexarServicos } from '@/lib/pedido/calculo.ts'
import { rascunhoVazio } from '@/lib/pedido/edicao.ts'
import { reconciliarRascunho } from '@/lib/pedido/rascunho.ts'
import type { RascunhoDoPedido } from '@/lib/pedido/tipos.ts'
import { useSite } from '@/site/siteContext.ts'
import { ContextoPedido, type PedidoEmAndamento } from './usePedido.ts'

/**
 * O que o cliente já escolheu (serviços por pessoa, barbeiro e horário), só na memória da página:
 * navegar entre Home, Horário e Finalizar mantém, mas recarregar (F5) começa do zero. É conferido com o
 * catálogo de agora: serviço que saiu do ar é tirado.
 */
export function PedidoProvider({ children }: { children: ReactNode }) {
  const { site } = useSite()
  const servicos = useMemo(() => indexarServicos(site.categorias), [site.categorias])
  const barbeiroIds = useMemo(() => site.barbeiros.map((barbeiro) => barbeiro.id), [site.barbeiros])
  const [atual, definirAtual] = useState(rascunhoVazio)
  const rascunho = useMemo(() => reconciliarRascunho(atual, servicos, barbeiroIds), [atual, servicos, barbeiroIds])
  const total = useMemo(() => calcularPedido(rascunho.pessoas, servicos), [rascunho.pessoas, servicos])

  const alterar = useCallback((mudanca: (atual: RascunhoDoPedido) => RascunhoDoPedido) => definirAtual(mudanca(rascunho)), [rascunho])
  const valor = useMemo<PedidoEmAndamento>(() => ({ rascunho, servicos, total, alterar }), [rascunho, servicos, total, alterar])

  return <ContextoPedido.Provider value={valor}>{children}</ContextoPedido.Provider>
}
