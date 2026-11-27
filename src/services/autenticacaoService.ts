import type { AlterarSenhaPedidoDto, LoginPedidoDto, SessaoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Quem está logado agora. Rejeita com `ErroDeApi` 401 se não há sessão. */
export function consultarSessao(): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/sessao')
}

export function entrarNoPainel(pedido: LoginPedidoDto): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/login', { metodo: 'POST', corpo: pedido })
}

export async function sairDoPainel(): Promise<void> {
  await clienteApi.chamar('/auth/logout', { metodo: 'POST', corpo: {} })
}

export async function trocarSenhaDoPainel(pedido: AlterarSenhaPedidoDto): Promise<void> {
  await clienteApi.chamar('/auth/senha', { metodo: 'POST', corpo: pedido })
}

/** Guarda a cor do tema do painel de quem está logado e devolve a sessão atualizada. */
export function trocarTemaDoPainel(cor: string): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/tema', { metodo: 'PUT', corpo: { cor } })
}
