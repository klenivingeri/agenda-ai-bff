import type { MembroAdminDto, MembroPedidoDto, NovoMembroPedidoDto, RedefinirSenhaPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Toda a equipe, ativos ou não. Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarEquipe(): Promise<MembroAdminDto[]> {
  return clienteApi.chamar<MembroAdminDto[]>('/painel/equipe')
}

export function incluirMembro(pedido: NovoMembroPedidoDto): Promise<MembroAdminDto> {
  return clienteApi.chamar<MembroAdminDto>('/painel/equipe', { metodo: 'POST', corpo: pedido })
}

export function editarMembro(id: string, pedido: MembroPedidoDto): Promise<MembroAdminDto> {
  return clienteApi.chamar<MembroAdminDto>(`/painel/equipe/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: pedido })
}

export function redefinirSenhaDoMembro(id: string, pedido: RedefinirSenhaPedidoDto): Promise<{ ok: true }> {
  return clienteApi.chamar<{ ok: true }>(`/painel/equipe/${encodeURIComponent(id)}/senha`, { metodo: 'POST', corpo: pedido })
}
