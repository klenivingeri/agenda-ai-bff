import type { AtendimentosDoDiaDto, AtendimentosDoMesDto, NomeDoServicoDto, ServicoRankeadoDto } from '../../shared/contracts.ts'

/** Cores das fatias da pizza, por posição no ranking; o que passa do limite vira "Outros", em cinza. */
const CORES_DAS_FATIAS = ['#2563eb', '#16a34a', '#f59e0b', '#db2777', '#7c3aed'] as const
const COR_DE_OUTROS = '#9ca3af'

/** Cor do serviço na posição `indice` do ranking (0 é o primeiro): a mesma da fatia da pizza e da barra do ranking. */
export function corDaPosicao(indice: number): string {
  return CORES_DAS_FATIAS[indice] ?? COR_DE_OUTROS
}

export interface FatiaDaPizza {
  chave: string
  nome: string
  quantidade: number
  /** De 0 a 100. */
  percentual: number
  cor: string
  /** Onde a fatia começa e termina no círculo, de 0 a 100. */
  de: number
  ate: number
}

function emFatias(itens: readonly { chave: string; nome: string; quantidade: number }[], total: number): FatiaDaPizza[] {
  let acumulado = 0
  return itens.map((item, indice) => {
    const percentual = (item.quantidade / total) * 100
    const fatia = { ...item, percentual, cor: corDaPosicao(indice), de: acumulado, ate: acumulado + percentual }
    acumulado += percentual
    return fatia
  })
}

/**
 * Os `maximo` serviços mais pedidos e, se sobrar, uma fatia "Outros" com o resto. O ranking já chega ordenado.
 * Exemplo: com 6 serviços e `maximo` 5, saem 6 fatias, a última com `nome` "Outros".
 */
export function fatiasDaPizza(ranking: readonly ServicoRankeadoDto[], maximo: number = CORES_DAS_FATIAS.length): FatiaDaPizza[] {
  const total = ranking.reduce((soma, item) => soma + item.quantidade, 0)
  if (total === 0) return []
  const principais = ranking.slice(0, maximo).map((item) => ({ chave: item.servicoId, nome: item.nome, quantidade: item.quantidade }))
  const restante = ranking.slice(maximo).reduce((soma, item) => soma + item.quantidade, 0)
  const outros = restante > 0 ? [{ chave: 'outros', nome: 'Outros', quantidade: restante }] : []
  return emFatias([...principais, ...outros], total)
}

/** Valor do `background` da pizza (CSS `conic-gradient`, sem biblioteca de gráficos). Sem fatias, um círculo cinza. */
export function gradienteDaPizza(fatias: readonly FatiaDaPizza[]): string {
  if (fatias.length === 0) return `conic-gradient(${COR_DE_OUTROS} 0% 100%)`
  return `conic-gradient(${fatias.map((fatia) => `${fatia.cor} ${fatia.de}% ${fatia.ate}%`).join(', ')})`
}

export interface ResumoDoPeriodo {
  total: number
  receita: number
  /** Do mais pedido ao menos pedido; empate desempata pelo nome. */
  ranking: ServicoRankeadoDto[]
}

type LinhaDoPeriodo = Pick<AtendimentosDoDiaDto, 'servicoId' | 'quantidade' | 'receita'>

/** Último dia de "AAAA-MM", em UTC (a data já é do fuso da barbearia). */
function ultimoDiaDoMes(mes: string): string {
  const [ano = 0, numero = 1] = mes.split('-').map(Number)
  return `${mes}-${String(new Date(Date.UTC(ano, numero, 0)).getUTCDate()).padStart(2, '0')}`
}

/** Linhas do período: as dos dias dentro dele e as dos meses que cabem **inteiros** nele (mês só entra somado). */
function linhasDoPeriodo(dias: readonly AtendimentosDoDiaDto[], meses: readonly AtendimentosDoMesDto[], inicio: string, fim: string): LinhaDoPeriodo[] {
  const doMes = meses.filter((linha) => `${linha.mes}-01` >= inicio && ultimoDiaDoMes(linha.mes) <= fim)
  return [...dias.filter((linha) => linha.dia >= inicio && linha.dia <= fim), ...doMes]
}

/**
 * Soma os atendimentos entre `inicio` e `fim` (inclusive, "AAAA-MM-DD") e monta o ranking do período: os dias dentro
 * dele e os meses fechados que cabem inteiros nele.
 * Exemplo: sem nenhuma linha no intervalo, `total` é 0 e `ranking` é vazio.
 */
export function resumoDoPeriodo(dias: readonly AtendimentosDoDiaDto[], meses: readonly AtendimentosDoMesDto[], servicos: readonly NomeDoServicoDto[], inicio: string, fim: string): ResumoDoPeriodo {
  const nomes = new Map(servicos.map((servico) => [servico.servicoId, servico.nome]))
  const porServico = new Map<string, ServicoRankeadoDto>()
  for (const linha of linhasDoPeriodo(dias, meses, inicio, fim)) {
    const atual = porServico.get(linha.servicoId) ?? { servicoId: linha.servicoId, nome: nomes.get(linha.servicoId) ?? 'Serviço', quantidade: 0, receita: 0, percentual: 0 }
    porServico.set(linha.servicoId, { ...atual, quantidade: atual.quantidade + linha.quantidade, receita: atual.receita + linha.receita })
  }
  const itens = [...porServico.values()]
  const total = itens.reduce((soma, item) => soma + item.quantidade, 0)
  const ranking = itens.sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, 'pt-BR')).map((item) => ({ ...item, percentual: (item.quantidade / total) * 100 }))
  return { total, receita: itens.reduce((soma, item) => soma + item.receita, 0), ranking }
}
