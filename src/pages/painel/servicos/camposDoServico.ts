import type { PerguntaPedidoDto, ServicoAdminDto, ServicoPedidoDto } from '../../../../shared/contracts.ts'
import { lerNumeroDigitado, numeroParaCampo } from '@/lib/formatacao.ts'

/** Valores numéricos ficam como texto no formulário (o usuário digita "40,5" ou "-10"); viram número só ao enviar. */
export interface CamposDaOpcao {
  rotulo: string
  ajusteDuracaoMin: string
  ajustePreco: string
}

export interface CamposDaPergunta {
  /** Ausente em pergunta nova. Perguntas já salvas mantêm o id para o histórico continuar apontando para elas. */
  id?: string
  enunciado: string
  opcoes: CamposDaOpcao[]
}

export interface CamposDoServico {
  categoriaId: string
  /** Vazio = sem subcategoria. */
  subcategoria: string
  nome: string
  descricao: string
  preco: string
  duracaoBaseMin: string
  ativo: boolean
  perguntas: CamposDaPergunta[]
}

export const novaOpcao = (): CamposDaOpcao => ({ rotulo: '', ajusteDuracaoMin: '0', ajustePreco: '0' })

export const novaPergunta = (): CamposDaPergunta => ({ enunciado: '', opcoes: [novaOpcao(), novaOpcao()] })

function camposDaPergunta(pergunta: ServicoAdminDto['perguntas'][number]): CamposDaPergunta {
  const opcoes = pergunta.opcoes.map((opcao) => ({
    rotulo: opcao.rotulo,
    ajusteDuracaoMin: numeroParaCampo(opcao.ajusteDuracaoMin),
    ajustePreco: numeroParaCampo(opcao.ajustePreco),
  }))
  return { id: pergunta.id, enunciado: pergunta.enunciado, opcoes }
}

/** Valores iniciais do formulário: os do serviço que está sendo editado, ou os de um serviço novo na categoria dada. */
export function camposDoServico(servico: ServicoAdminDto | null, categoriaPadraoId: string): CamposDoServico {
  if (!servico) {
    return { categoriaId: categoriaPadraoId, subcategoria: '', nome: '', descricao: '', preco: '', duracaoBaseMin: '30', ativo: true, perguntas: [] }
  }
  return {
    categoriaId: servico.categoriaId,
    subcategoria: servico.subcategoria ?? '',
    nome: servico.nome,
    descricao: servico.descricao,
    preco: numeroParaCampo(servico.preco),
    duracaoBaseMin: numeroParaCampo(servico.duracaoBaseMin),
    ativo: servico.ativo,
    perguntas: servico.perguntas.map(camposDaPergunta),
  }
}

/** Ajuste da opção é opcional: campo vazio significa "não muda" (0). */
const lerAjuste = (texto: string, rotulo: string): number => (texto.trim() === '' ? 0 : lerNumeroDigitado(texto, rotulo))

function paraPerguntaPedido(pergunta: CamposDaPergunta, indice: number): PerguntaPedidoDto {
  const posicao = `Pergunta ${indice + 1}`
  if (!pergunta.enunciado.trim()) throw new Error(`${posicao}: informe o enunciado.`)
  const opcoes = pergunta.opcoes.map((opcao, posicaoDaOpcao) => {
    const local = `${posicao}, opção ${posicaoDaOpcao + 1}`
    if (!opcao.rotulo.trim()) throw new Error(`${local}: informe o texto da opção.`)
    return {
      rotulo: opcao.rotulo.trim(),
      ajusteDuracaoMin: lerAjuste(opcao.ajusteDuracaoMin, `${local}, minutos`),
      ajustePreco: lerAjuste(opcao.ajustePreco, `${local}, preço`),
    }
  })
  return { id: pergunta.id, enunciado: pergunta.enunciado.trim(), opcoes }
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo (limites, duplicados, categoria). */
export function paraServicoPedido(campos: CamposDoServico): ServicoPedidoDto {
  if (!campos.categoriaId) throw new Error('Escolha a categoria do serviço.')
  if (!campos.nome.trim()) throw new Error('Informe o nome do serviço.')
  return {
    categoriaId: campos.categoriaId,
    subcategoria: campos.subcategoria || null,
    nome: campos.nome.trim(),
    descricao: campos.descricao.trim(),
    preco: lerNumeroDigitado(campos.preco, 'Preço'),
    duracaoBaseMin: lerNumeroDigitado(campos.duracaoBaseMin, 'Duração'),
    ativo: campos.ativo,
    perguntas: campos.perguntas.map(paraPerguntaPedido),
  }
}

/** Troca o item da posição, sem mexer na lista original. */
export function substituirNaLista<Item>(lista: readonly Item[], posicao: number, novo: Item): Item[] {
  return lista.map((item, indice) => (indice === posicao ? novo : item))
}

export function removerDaLista<Item>(lista: readonly Item[], posicao: number): Item[] {
  return lista.filter((_, indice) => indice !== posicao)
}
