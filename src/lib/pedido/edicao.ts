import type { HorarioEscolhido, ItemEscolhido, PessoaDoPedido, RascunhoDoPedido } from './tipos.ts'

/** Teto de pessoas num agendamento. O limite de verdade ainda está em aberto (docs/explore.md, 2.2.1); este só evita um pedido absurdo. */
export const MAXIMO_DE_PESSOAS = 5

const PREFIXO_DO_ID = 'pessoa-'

export function novaPessoa(numero: number): PessoaDoPedido {
  return { id: `${PREFIXO_DO_ID}${numero}`, nome: numero === 1 ? 'Eu' : `Pessoa ${numero}`, itens: [] }
}

export function rascunhoVazio(): RascunhoDoPedido {
  return { pessoas: [novaPessoa(1)], barbeiroId: null, horario: null }
}

/** O nome segue a posição na lista ("Eu", "Pessoa 2", ...), então remover alguém não deixa buraco; o id continua o mesmo. */
const nomeNaPosicao = (indice: number): string => (indice === 0 ? 'Eu' : `${indice + 1}º Pessoa`)

/** Mudar o que foi pedido muda a duração, então o horário já tocado deixa de valer. */
const comPessoas = (rascunho: RascunhoDoPedido, pessoas: PessoaDoPedido[]): RascunhoDoPedido => ({
  ...rascunho,
  pessoas: pessoas.map((pessoa, indice) => ({ ...pessoa, nome: nomeNaPosicao(indice) })),
  horario: null,
})

function trocarItens(rascunho: RascunhoDoPedido, pessoaId: string, trocar: (itens: ItemEscolhido[]) => ItemEscolhido[]): RascunhoDoPedido {
  const pessoas = rascunho.pessoas.map((pessoa) => (pessoa.id === pessoaId ? { ...pessoa, itens: trocar(pessoa.itens) } : pessoa))
  return comPessoas(rascunho, pessoas)
}

/** Inclui o serviço ou, se a pessoa já o tem, troca as respostas dele. */
export function definirItem(rascunho: RascunhoDoPedido, pessoaId: string, item: ItemEscolhido): RascunhoDoPedido {
  return trocarItens(rascunho, pessoaId, (itens) => [...itens.filter((atual) => atual.servicoId !== item.servicoId), item])
}

export function removerItem(rascunho: RascunhoDoPedido, pessoaId: string, servicoId: string): RascunhoDoPedido {
  return trocarItens(rascunho, pessoaId, (itens) => itens.filter((item) => item.servicoId !== servicoId))
}

const numeroDaPessoa = (pessoa: PessoaDoPedido): number => Number(pessoa.id.slice(PREFIXO_DO_ID.length)) || 0

/** Acrescenta uma pessoa ao fim. O número vem do maior já usado, para o id não repetir depois de remover alguém. */
export function adicionarPessoa(rascunho: RascunhoDoPedido): RascunhoDoPedido {
  if (rascunho.pessoas.length >= MAXIMO_DE_PESSOAS) return rascunho
  const proximo = Math.max(...rascunho.pessoas.map(numeroDaPessoa)) + 1
  return comPessoas(rascunho, [...rascunho.pessoas, novaPessoa(proximo)])
}

/** A última pessoa não sai: o agendamento sempre tem ao menos quem o fez. */
export function removerPessoa(rascunho: RascunhoDoPedido, pessoaId: string): RascunhoDoPedido {
  if (rascunho.pessoas.length <= 1) return rascunho
  return comPessoas(rascunho, rascunho.pessoas.filter((pessoa) => pessoa.id !== pessoaId))
}

/** Trocar de barbeiro muda os horários livres, então o horário já tocado deixa de valer. */
export function definirBarbeiro(rascunho: RascunhoDoPedido, barbeiroId: string | null): RascunhoDoPedido {
  return { ...rascunho, barbeiroId, horario: null }
}

export function definirHorario(rascunho: RascunhoDoPedido, horario: HorarioEscolhido | null): RascunhoDoPedido {
  return { ...rascunho, horario }
}

/** A pessoa escolhida na tela; se ela já saiu do rascunho, a primeira. O rascunho nunca fica sem pessoas. */
export function pessoaOuPrimeira(rascunho: RascunhoDoPedido, pessoaId: string | null): PessoaDoPedido {
  const achada = rascunho.pessoas.find((pessoa) => pessoa.id === pessoaId) ?? rascunho.pessoas[0]
  if (!achada) throw new Error(`Rascunho sem pessoas (recebido: ${JSON.stringify(rascunho.pessoas)}). Esperado: ao menos uma.`)
  return achada
}
