import type { CatalogoAdminDto } from '../../../shared/contracts.ts'
import { lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { atualizarCategoria, atualizarServico, criarCategoria, criarServico } from '../services/catalogoAdmin.ts'
import { paraCategoriaAdminDto, paraServicoAdminDto } from '../services/mapeadores.ts'
import { lerCategoriaPedido, lerServicoPedido } from '../services/validacaoCatalogo.ts'
import { autorizarPagina } from './autorizacao.ts'

/** GET /painel/catalogo: categorias e serviços, ativos ou não. Só o admin. */
export const consultarCatalogoAdmin: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  const [categorias, servicos] = await Promise.all([repositorios.catalogo.listarCategorias(membro.tenant), repositorios.catalogo.listarServicos(membro.tenant)])
  const catalogo: CatalogoAdminDto = { categorias: categorias.map(paraCategoriaAdminDto), servicos: servicos.map(paraServicoAdminDto) }
  return respostaJson(catalogo)
}

/** POST /painel/categorias */
export const incluirCategoria: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  const pedido = lerCategoriaPedido(await lerCorpoJson(contexto.requisicao))
  const categoria = await criarCategoria(repositorios.catalogo, membro.tenant, pedido)
  return respostaJson(paraCategoriaAdminDto(categoria), 201)
}

/** PUT /painel/categorias/:id */
export const editarCategoria: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  const pedido = lerCategoriaPedido(await lerCorpoJson(contexto.requisicao))
  const categoria = await atualizarCategoria(repositorios.catalogo, membro.tenant, contexto.parametros.id ?? '', pedido)
  return respostaJson(paraCategoriaAdminDto(categoria))
}

/** POST /painel/servicos */
export const incluirServico: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  const pedido = lerServicoPedido(await lerCorpoJson(contexto.requisicao))
  const servico = await criarServico(repositorios.catalogo, membro.tenant, pedido)
  return respostaJson(paraServicoAdminDto(servico), 201)
}

/** PUT /painel/servicos/:id */
export const editarServico: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  const pedido = lerServicoPedido(await lerCorpoJson(contexto.requisicao))
  const servico = await atualizarServico(repositorios.catalogo, membro.tenant, contexto.parametros.id ?? '', pedido)
  return respostaJson(paraServicoAdminDto(servico))
}
