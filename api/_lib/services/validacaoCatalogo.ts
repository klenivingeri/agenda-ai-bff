import {
  LIMITES_CATALOGO,
  type CategoriaPedidoDto,
  type OpcaoPerguntaDto,
  type PerguntaPedidoDto,
  type ServicoPedidoDto,
} from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import {
  campoInvalido,
  lerBooleano,
  lerLista,
  lerNumero,
  lerObjeto,
  lerPreco,
  lerTexto,
  lerTextoLivre,
  type FaixaNumerica,
} from './leituraDeCampos.ts'

function lerSubcategorias(valor: unknown): string[] {
  const itens = lerLista(valor, 'subcategorias', LIMITES_CATALOGO.subcategoriasPorCategoria)
  const nomes = itens.map((item) => lerTexto(item, 'subcategorias', LIMITES_CATALOGO.subcategoria))
  const repetida = nomes.find((nome, indice) => nomes.findIndex((outro) => outro.toLowerCase() === nome.toLowerCase()) !== indice)
  if (repetida) throw campoInvalido('subcategorias', repetida, 'nomes diferentes entre si (sem repetir)')
  return nomes
}

/** Valida o corpo de criação ou edição de categoria. */
export function lerCategoriaPedido(corpo: unknown): CategoriaPedidoDto {
  const dados = lerObjeto(corpo, 'corpo')
  return {
    nome: lerTexto(dados.nome, 'nome', LIMITES_CATALOGO.nomeCategoria),
    subcategorias: lerSubcategorias(dados.subcategorias),
    ativa: lerBooleano(dados.ativa, 'ativa'),
  }
}

const FAIXA_AJUSTE_DURACAO: FaixaNumerica = { minimo: -LIMITES_CATALOGO.duracaoMaximaMin, maximo: LIMITES_CATALOGO.duracaoMaximaMin, inteiro: true }
const FAIXA_AJUSTE_PRECO: FaixaNumerica = { minimo: -LIMITES_CATALOGO.precoMaximo, maximo: LIMITES_CATALOGO.precoMaximo, inteiro: false }

function lerOpcao(valor: unknown): OpcaoPerguntaDto {
  const dados = lerObjeto(valor, 'opcoes')
  return {
    rotulo: lerTexto(dados.rotulo, 'opcoes.rotulo', LIMITES_CATALOGO.rotuloOpcao),
    ajusteDuracaoMin: lerNumero(dados.ajusteDuracaoMin, 'opcoes.ajusteDuracaoMin', FAIXA_AJUSTE_DURACAO),
    ajustePreco: lerPreco(dados.ajustePreco, 'opcoes.ajustePreco', FAIXA_AJUSTE_PRECO),
  }
}

function lerPergunta(valor: unknown): PerguntaPedidoDto {
  const dados = lerObjeto(valor, 'perguntas')
  const opcoes = lerLista(dados.opcoes, 'perguntas.opcoes', LIMITES_CATALOGO.opcoesPorPergunta).map(lerOpcao)
  if (opcoes.length < 2) throw campoInvalido('perguntas.opcoes', `${opcoes.length} opção`, 'ao menos 2 opções por pergunta')
  const id = dados.id === undefined ? undefined : lerTexto(dados.id, 'perguntas.id', 64)
  return { id, enunciado: lerTexto(dados.enunciado, 'perguntas.enunciado', LIMITES_CATALOGO.enunciadoPergunta), opcoes }
}

/** Menor duração possível do serviço: a base mais o menor ajuste de cada pergunta. Tem de ficar acima de zero. */
function conferirDuracaoMinima(duracaoBaseMin: number, perguntas: PerguntaPedidoDto[]): void {
  const menorAjuste = (pergunta: PerguntaPedidoDto): number => Math.min(...pergunta.opcoes.map((opcao) => opcao.ajusteDuracaoMin))
  const minima = duracaoBaseMin + perguntas.reduce((soma, pergunta) => soma + menorAjuste(pergunta), 0)
  if (minima >= 1) return
  throw new ErroHttp(400, 'DURACAO_INVALIDA', `Duração mínima do serviço inválida (recebido: ${minima} min, base mais as respostas que mais reduzem). Esperado: ao menos 1 min.`)
}

const FAIXA_DURACAO: FaixaNumerica = { minimo: 1, maximo: LIMITES_CATALOGO.duracaoMaximaMin, inteiro: true }
const FAIXA_PRECO: FaixaNumerica = { minimo: 0, maximo: LIMITES_CATALOGO.precoMaximo, inteiro: false }

function lerSubcategoria(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null
  return lerTexto(valor, 'subcategoria', LIMITES_CATALOGO.subcategoria)
}

/** Valida o corpo de criação ou edição de serviço. Não confere a categoria: isso depende do banco. */
export function lerServicoPedido(corpo: unknown): ServicoPedidoDto {
  const dados = lerObjeto(corpo, 'corpo')
  const perguntas = lerLista(dados.perguntas, 'perguntas', LIMITES_CATALOGO.perguntasPorServico).map(lerPergunta)
  const duracaoBaseMin = lerNumero(dados.duracaoBaseMin, 'duracaoBaseMin', FAIXA_DURACAO)
  conferirDuracaoMinima(duracaoBaseMin, perguntas)
  return {
    categoriaId: lerTexto(dados.categoriaId, 'categoriaId', 64),
    subcategoria: lerSubcategoria(dados.subcategoria),
    nome: lerTexto(dados.nome, 'nome', LIMITES_CATALOGO.nomeServico),
    descricao: lerTextoLivre(dados.descricao, 'descricao', LIMITES_CATALOGO.descricaoServico),
    preco: lerPreco(dados.preco, 'preco', FAIXA_PRECO),
    duracaoBaseMin,
    ativo: lerBooleano(dados.ativo, 'ativo'),
    perguntas,
  }
}
