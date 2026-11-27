import type { CategoriaDto, OpcaoPerguntaDto, ServicoDto } from '../../../shared/contracts.ts'
import { formatarDuracao, formatarPreco } from '../formatacao.ts'
import { valorDoItem, valorMinimoDoServico } from './calculo.ts'
import type { ItemEscolhido } from './tipos.ts'

export interface GrupoDeServicos {
  /** Subcategoria; `null` para os serviços que não têm. */
  titulo: string | null
  servicos: ServicoDto[]
}

/** Serviços da categoria separados por subcategoria, na ordem em que o painel as cadastrou. Os sem subcategoria vêm primeiro. */
export function agruparPorSubcategoria(categoria: CategoriaDto): GrupoDeServicos[] {
  const titulos: (string | null)[] = [null, ...categoria.subcategorias]
  return titulos
    .map((titulo) => ({ titulo, servicos: categoria.servicos.filter((servico) => servico.subcategoria === titulo) }))
    .filter((grupo) => grupo.servicos.length > 0)
}

/**
 * "30 min · R$ 40,00". Com perguntas e sem escolha ainda, mostra o menor valor com "a partir de",
 * porque a duração só fica definida depois das respostas (docs/explore.md, 2.1).
 */
export function descreverValor(servico: ServicoDto, item?: ItemEscolhido): string {
  const aPartirDe = servico.perguntas.length > 0 && item === undefined
  const valor = item ? valorDoItem(servico, item.respostas) : valorMinimoDoServico(servico)
  const texto = `${formatarDuracao(valor.duracaoMin)} · ${formatarPreco(valor.preco)}`
  return aPartirDe ? `a partir de ${texto}` : texto
}

/** O que a pessoa respondeu, uma linha por pergunta: "Tamanho do cabelo: Médio". Resposta que não existe mais é omitida. */
export function descreverRespostas(servico: ServicoDto, item: ItemEscolhido): string[] {
  return servico.perguntas.flatMap((pergunta) => {
    const opcao = pergunta.opcoes[item.respostas[pergunta.id] ?? -1]
    return opcao ? [`${pergunta.enunciado}: ${opcao.rotulo}`] : []
  })
}

/** Efeito de uma opção na duração e no preço: "+30 min · +R$ 20,00". Opção que não muda nada devolve "". */
export function descreverAjuste(opcao: OpcaoPerguntaDto): string {
  const partes: string[] = []
  if (opcao.ajusteDuracaoMin !== 0) partes.push(`${opcao.ajusteDuracaoMin > 0 ? '+' : '−'}${formatarDuracao(Math.abs(opcao.ajusteDuracaoMin))}`)
  if (opcao.ajustePreco !== 0) partes.push(`${opcao.ajustePreco > 0 ? '+' : '−'}${formatarPreco(Math.abs(opcao.ajustePreco))}`)
  return partes.join(' · ')
}

/** "1 serviço", "3 serviços". */
export function descreverQuantidade(quantidade: number): string {
  return quantidade === 1 ? '1 serviço' : `${quantidade} serviços`
}
