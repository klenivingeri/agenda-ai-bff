import { itemCompleto } from './calculo.ts'
import type { ItemEscolhido, RascunhoDoPedido, ServicosPorId } from './tipos.ts'

const itemAindaVale = (item: ItemEscolhido, servicos: ServicosPorId): boolean => {
  const servico = servicos.get(item.servicoId)
  return servico !== undefined && itemCompleto(servico, item.respostas)
}

/**
 * Confere o rascunho com o catálogo de agora: serviço que saiu do ar, ou cujas perguntas mudaram,
 * é tirado, e barbeiro que não atende mais volta a "qualquer". Se algo saiu, o horário tocado também deixa de valer.
 */
export function reconciliarRascunho(rascunho: RascunhoDoPedido, servicos: ServicosPorId, barbeiroIds: readonly string[]): RascunhoDoPedido {
  const pessoas = rascunho.pessoas.map((pessoa) => ({ ...pessoa, itens: pessoa.itens.filter((item) => itemAindaVale(item, servicos)) }))
  const barbeiroId = rascunho.barbeiroId !== null && barbeiroIds.includes(rascunho.barbeiroId) ? rascunho.barbeiroId : null
  const mudou = barbeiroId !== rascunho.barbeiroId || pessoas.some((pessoa, i) => pessoa.itens.length !== rascunho.pessoas[i]?.itens.length)
  return { pessoas, barbeiroId, horario: mudou ? null : rascunho.horario }
}
