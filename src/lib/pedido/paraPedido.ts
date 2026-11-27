import type { PedidoAgendamentoDto } from '../../../shared/contracts.ts'
import type { RascunhoDoPedido } from './tipos.ts'

/**
 * Rascunho + contato -> corpo de `POST /agendamentos`. Sem horário escolhido não há pedido (`null`).
 * Pessoa sem serviço fica de fora. Preço e duração não vão: o servidor recalcula tudo.
 */
export function montarPedidoDeAgendamento(rascunho: RascunhoDoPedido, nome: string, telefone: string): PedidoAgendamentoDto | null {
  if (!rascunho.horario) return null
  const pessoas = rascunho.pessoas
    .filter((pessoa) => pessoa.itens.length > 0)
    .map((pessoa) => ({ nome: pessoa.nome, itens: pessoa.itens.map(({ servicoId, respostas }) => ({ servicoId, respostas: { ...respostas } })) }))
  return { nome, telefone, inicio: rascunho.horario.inicio, barbeiroId: rascunho.horario.barbeiroId, pessoas }
}
