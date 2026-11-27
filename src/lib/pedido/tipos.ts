import type { ServicoDto } from '../../../shared/contracts.ts'

/** Respostas do questionário de um serviço: id da pergunta → posição da opção escolhida em `opcoes`. */
export type RespostasDoItem = Readonly<Record<string, number>>

export interface ItemEscolhido {
  servicoId: string
  respostas: RespostasDoItem
}

/** Quem recebe os serviços. No atendimento seguido, as pessoas são atendidas uma depois da outra (docs/explore.md, 2.2.1). */
export interface PessoaDoPedido {
  id: string
  nome: string
  itens: ItemEscolhido[]
}

/** Horário que o cliente tocou em `/horario`. `barbeiroId` nulo = qualquer barbeiro (quem resolve é o servidor, na etapa 7). */
export interface HorarioEscolhido {
  inicio: string
  hora: string
  barbeiroId: string | null
}

/** O que o cliente já escolheu e fica guardado no navegador até ele finalizar. */
export interface RascunhoDoPedido {
  pessoas: PessoaDoPedido[]
  barbeiroId: string | null
  horario: HorarioEscolhido | null
}

export type ServicosPorId = ReadonlyMap<string, ServicoDto>
