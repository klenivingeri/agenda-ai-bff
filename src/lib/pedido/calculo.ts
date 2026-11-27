import {
  LIMITES_HORARIOS,
  type CategoriaDto,
  type OpcaoPerguntaDto,
  type PerguntaServicoDto,
  type ServicoDto,
} from '../../../shared/contracts.ts'
import { formatarDuracao } from '../formatacao.ts'
import type { PessoaDoPedido, RespostasDoItem, ServicosPorId } from './tipos.ts'

export interface ValorDoItem {
  duracaoMin: number
  preco: number
}

export interface TotalDoPedido extends ValorDoItem {
  /** Quantidade de serviços somando todas as pessoas. */
  quantidade: number
}

/** Evita sobras de ponto flutuante (0,1 + 0,2) no preço mostrado. */
const emCentavos = (valor: number): number => Math.round(valor * 100) / 100

export function indexarServicos(categorias: readonly CategoriaDto[]): Map<string, ServicoDto> {
  const indice = new Map<string, ServicoDto>()
  for (const categoria of categorias) {
    for (const servico of categoria.servicos) indice.set(servico.id, servico)
  }
  return indice
}

function opcaoEscolhida(pergunta: PerguntaServicoDto, respostas: RespostasDoItem): OpcaoPerguntaDto | undefined {
  return pergunta.opcoes[respostas[pergunta.id] ?? -1]
}

/** Todas as perguntas do serviço têm uma opção válida escolhida. Serviço sem pergunta está sempre completo. */
export function itemCompleto(servico: ServicoDto, respostas: RespostasDoItem): boolean {
  return servico.perguntas.every((pergunta) => opcaoEscolhida(pergunta, respostas) !== undefined)
}

/** Duração e preço do serviço com as respostas dadas; pergunta sem resposta ainda não altera nada. */
export function valorDoItem(servico: ServicoDto, respostas: RespostasDoItem): ValorDoItem {
  let duracaoMin = servico.duracaoBaseMin
  let preco = servico.preco
  for (const pergunta of servico.perguntas) {
    const opcao = opcaoEscolhida(pergunta, respostas)
    duracaoMin += opcao?.ajusteDuracaoMin ?? 0
    preco += opcao?.ajustePreco ?? 0
  }
  return { duracaoMin, preco: emCentavos(preco) }
}

const menorAjuste = (pergunta: PerguntaServicoDto, campo: 'ajusteDuracaoMin' | 'ajustePreco'): number =>
  Math.min(...pergunta.opcoes.map((opcao) => opcao[campo]))

/** O menor valor possível do serviço: é o que o cartão mostra com "a partir de" quando há perguntas. */
export function valorMinimoDoServico(servico: ServicoDto): ValorDoItem {
  const duracao = servico.perguntas.reduce((soma, pergunta) => soma + menorAjuste(pergunta, 'ajusteDuracaoMin'), servico.duracaoBaseMin)
  const preco = servico.perguntas.reduce((soma, pergunta) => soma + menorAjuste(pergunta, 'ajustePreco'), servico.preco)
  return { duracaoMin: duracao, preco: emCentavos(preco) }
}

/** Soma o pedido todo. Item de serviço que saiu do catálogo é ignorado (o rascunho é reconciliado ao abrir). */
export function calcularPedido(pessoas: readonly PessoaDoPedido[], servicos: ServicosPorId): TotalDoPedido {
  const total: TotalDoPedido = { duracaoMin: 0, preco: 0, quantidade: 0 }
  for (const item of pessoas.flatMap((pessoa) => pessoa.itens)) {
    const servico = servicos.get(item.servicoId)
    if (!servico) continue
    const valor = valorDoItem(servico, item.respostas)
    total.duracaoMin += valor.duracaoMin
    total.preco += valor.preco
    total.quantidade += 1
  }
  return { ...total, preco: emCentavos(total.preco) }
}

/** Por que o pedido ainda não pode seguir para os horários, ou `null` quando pode. */
export function motivoDeBloqueio(total: TotalDoPedido): string | null {
  if (total.quantidade === 0) return 'Escolha ao menos um serviço.'
  if (total.duracaoMin > LIMITES_HORARIOS.duracaoMaximaMin) {
    return `A duração total (${formatarDuracao(total.duracaoMin)}) passa do máximo de ${formatarDuracao(LIMITES_HORARIOS.duracaoMaximaMin)} por agendamento.`
  }
  return null
}
