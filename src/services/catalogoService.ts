import type {
  CatalogoAdminDto,
  CategoriaAdminDto,
  CategoriaPedidoDto,
  ServicoAdminDto,
  ServicoPedidoDto,
} from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Catálogo inteiro do painel (inclui inativos). Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarCatalogoAdmin(): Promise<CatalogoAdminDto> {
  return clienteApi.chamar<CatalogoAdminDto>('/painel/catalogo')
}

export function incluirCategoria(pedido: CategoriaPedidoDto): Promise<CategoriaAdminDto> {
  return clienteApi.chamar<CategoriaAdminDto>('/painel/categorias', { metodo: 'POST', corpo: pedido })
}

export function editarCategoria(id: string, pedido: CategoriaPedidoDto): Promise<CategoriaAdminDto> {
  return clienteApi.chamar<CategoriaAdminDto>(`/painel/categorias/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: pedido })
}

export function incluirServico(pedido: ServicoPedidoDto): Promise<ServicoAdminDto> {
  return clienteApi.chamar<ServicoAdminDto>('/painel/servicos', { metodo: 'POST', corpo: pedido })
}

export function editarServico(id: string, pedido: ServicoPedidoDto): Promise<ServicoAdminDto> {
  return clienteApi.chamar<ServicoAdminDto>(`/painel/servicos/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: pedido })
}
