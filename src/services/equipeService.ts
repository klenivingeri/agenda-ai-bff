import type { MembroAdminDto, MembroPedidoDto, NovoMembroPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'
import { gravarEsquecendoLeituras, leiturasDoPainel } from './leiturasDoPainel.ts'

/** Toda a equipe, ativos ou não. Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarEquipe(): Promise<MembroAdminDto[]> {
  return leiturasDoPainel.ler('equipe', () => clienteApi.chamar<MembroAdminDto[]>('/painel/equipe'))
}

export function incluirMembro(pedido: NovoMembroPedidoDto): Promise<MembroAdminDto> {
  return gravarEsquecendoLeituras(() => clienteApi.chamar<MembroAdminDto>('/painel/equipe', { metodo: 'POST', corpo: pedido }))
}

export function editarMembro(id: string, pedido: MembroPedidoDto): Promise<MembroAdminDto> {
  return gravarEsquecendoLeituras(() => clienteApi.chamar<MembroAdminDto>(`/painel/equipe/${encodeURIComponent(id)}`, { metodo: 'PUT', corpo: pedido }))
}
