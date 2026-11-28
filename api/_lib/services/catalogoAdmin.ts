import { randomUUID } from 'node:crypto'
import { ObjectId } from '../models/objectId.ts'
import type { CategoriaPedidoDto, PerguntaPedidoDto, ServicoPedidoDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { CategoriaDoc, PerguntaServicoDoc, ServicoDoc } from '../models/documentos.ts'
import type { RepositorioCatalogo } from '../repositories/contratos.ts'

/**
 * Regras do catálogo editado no painel. Nada é apagado: desativar esconde do site, e os agendamentos
 * (etapa 7) guardam snapshot, então o histórico não depende de o serviço continuar existindo.
 */

const mesmoNome = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

const ehOutro = (id: ObjectId, ignorarId: ObjectId | null): boolean => ignorarId === null || !id.equals(ignorarId)

const proximaOrdem = (itens: readonly { ordem: number }[]): number => Math.max(-1, ...itens.map((item) => item.ordem)) + 1

function naoEncontrado(entidade: string, id: string): ErroHttp {
  return new ErroHttp(404, 'NAO_ENCONTRADO', `${entidade} não encontrada (recebido: ${JSON.stringify(id)}). Esperado: id de ${entidade.toLowerCase()} desta barbearia.`)
}

function nomeEmUso(entidade: string, nome: string): ErroHttp {
  return new ErroHttp(409, 'NOME_EM_USO', `Já existe ${entidade} com o nome ${JSON.stringify(nome)}. Use outro nome.`)
}

async function conferirNomeDaCategoria(catalogo: RepositorioCatalogo, tenant: string, nome: string, ignorarId: ObjectId | null): Promise<void> {
  const existentes = await catalogo.listarCategorias(tenant)
  const repetida = existentes.some((item) => mesmoNome(item.nome, nome) && ehOutro(item._id, ignorarId))
  if (repetida) throw nomeEmUso('uma categoria', nome)
}

/** Tirar uma subcategoria que ainda tem serviço deixaria o serviço apontando para algo que não existe. */
async function conferirSubcategoriasEmUso(catalogo: RepositorioCatalogo, categoria: CategoriaDoc, pedido: CategoriaPedidoDto): Promise<void> {
  const removidas = categoria.subcategorias.filter((nome) => !pedido.subcategorias.some((novo) => mesmoNome(novo, nome)))
  const servicos = await catalogo.listarServicos(categoria.tenant)
  const emUso = servicos.find((servico) => servico.categoriaId.equals(categoria._id) && removidas.includes(servico.subcategoria ?? ''))
  if (!emUso) return
  throw new ErroHttp(409, 'SUBCATEGORIA_EM_USO', `A subcategoria ${JSON.stringify(emUso.subcategoria)} ainda tem o serviço ${JSON.stringify(emUso.nome)}. Mude o serviço antes de remover a subcategoria.`)
}

export async function criarCategoria(catalogo: RepositorioCatalogo, tenant: string, pedido: CategoriaPedidoDto): Promise<CategoriaDoc> {
  await conferirNomeDaCategoria(catalogo, tenant, pedido.nome, null)
  const ordem = proximaOrdem(await catalogo.listarCategorias(tenant))
  const categoria: CategoriaDoc = { _id: new ObjectId(), tenant, nome: pedido.nome, ordem, subcategorias: pedido.subcategorias, ativa: pedido.ativa }
  await catalogo.salvarCategoria(categoria)
  return categoria
}

export async function atualizarCategoria(catalogo: RepositorioCatalogo, tenant: string, id: string, pedido: CategoriaPedidoDto): Promise<CategoriaDoc> {
  const atual = await catalogo.buscarCategoria(tenant, id)
  if (!atual) throw naoEncontrado('Categoria', id)
  await conferirNomeDaCategoria(catalogo, tenant, pedido.nome, atual._id)
  await conferirSubcategoriasEmUso(catalogo, atual, pedido)
  const categoria: CategoriaDoc = { ...atual, nome: pedido.nome, subcategorias: pedido.subcategorias, ativa: pedido.ativa }
  await catalogo.salvarCategoria(categoria)
  return categoria
}

/** A categoria tem de existir neste tenant, e a subcategoria (se houver) tem de ser uma das dela. */
async function conferirCategoriaDoServico(catalogo: RepositorioCatalogo, tenant: string, pedido: ServicoPedidoDto): Promise<ObjectId> {
  const categoria = await catalogo.buscarCategoria(tenant, pedido.categoriaId)
  if (!categoria) throw naoEncontrado('Categoria', pedido.categoriaId)
  const { subcategoria } = pedido
  if (subcategoria !== null && !categoria.subcategorias.some((nome) => mesmoNome(nome, subcategoria))) {
    throw new ErroHttp(400, 'SUBCATEGORIA_INVALIDA', `Subcategoria ${JSON.stringify(subcategoria)} não existe em ${JSON.stringify(categoria.nome)}. Esperado: ${JSON.stringify(categoria.subcategorias)}.`)
  }
  return categoria._id
}

async function conferirNomeDoServico(catalogo: RepositorioCatalogo, tenant: string, categoriaId: ObjectId, nome: string, ignorarId: ObjectId | null): Promise<void> {
  const existentes = await catalogo.listarServicos(tenant)
  const repetido = existentes.some((item) => item.categoriaId.equals(categoriaId) && mesmoNome(item.nome, nome) && ehOutro(item._id, ignorarId))
  if (repetido) throw nomeEmUso('um serviço nesta categoria', nome)
}

/** Pergunta nova ganha id; a que já tinha id mantém o dele, para o histórico continuar apontando para ela. */
const paraPerguntasDoc = (perguntas: PerguntaPedidoDto[]): PerguntaServicoDoc[] =>
  perguntas.map((pergunta) => ({ id: pergunta.id ?? randomUUID(), enunciado: pergunta.enunciado, opcoes: pergunta.opcoes }))

function montarServico(base: Pick<ServicoDoc, '_id' | 'tenant' | 'ordem' | 'restricaoCombinacao'>, categoriaId: ObjectId, pedido: ServicoPedidoDto): ServicoDoc {
  return {
    ...base,
    categoriaId,
    subcategoria: pedido.subcategoria,
    nome: pedido.nome,
    descricao: pedido.descricao,
    preco: pedido.preco,
    duracaoBaseMin: pedido.duracaoBaseMin,
    ativo: pedido.ativo,
    perguntas: paraPerguntasDoc(pedido.perguntas),
  }
}

export async function criarServico(catalogo: RepositorioCatalogo, tenant: string, pedido: ServicoPedidoDto): Promise<ServicoDoc> {
  const categoriaId = await conferirCategoriaDoServico(catalogo, tenant, pedido)
  await conferirNomeDoServico(catalogo, tenant, categoriaId, pedido.nome, null)
  const ordem = proximaOrdem(await catalogo.listarServicos(tenant))
  const servico = montarServico({ _id: new ObjectId(), tenant, ordem, restricaoCombinacao: [] }, categoriaId, pedido)
  await catalogo.salvarServico(servico)
  return servico
}

export async function atualizarServico(catalogo: RepositorioCatalogo, tenant: string, id: string, pedido: ServicoPedidoDto): Promise<ServicoDoc> {
  const atual = await catalogo.buscarServico(tenant, id)
  if (!atual) throw naoEncontrado('Serviço', id)
  const categoriaId = await conferirCategoriaDoServico(catalogo, tenant, pedido)
  await conferirNomeDoServico(catalogo, tenant, categoriaId, pedido.nome, atual._id)
  const servico = montarServico(atual, categoriaId, pedido)
  await catalogo.salvarServico(servico)
  return servico
}
