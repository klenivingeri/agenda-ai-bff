import type { LoginGooglePedidoDto, SessaoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'
import { gravarEsquecendoLeituras } from './leiturasDoPainel.ts'

/** Quem está logado agora. Rejeita com `ErroDeApi` 401 se não há sessão. */
export function consultarSessao(): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/sessao')
}

export function entrarNoPainel(pedido: LoginGooglePedidoDto): Promise<SessaoDto> {
  return gravarEsquecendoLeituras(() => clienteApi.chamar<SessaoDto>('/auth/google', { metodo: 'POST', corpo: pedido }))
}

export async function sairDoPainel(): Promise<void> {
  await gravarEsquecendoLeituras(() => clienteApi.chamar('/auth/logout', { metodo: 'POST', corpo: {} }))
}

/** O admin aceita os Termos de uso (a versão que ele viu) e recebe a sessão atualizada. */
export function aceitarTermosDeUso(versao: string): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/aceite-termos', { metodo: 'POST', corpo: { versao } })
}

/** Guarda a cor do tema do painel de quem está logado e devolve a sessão atualizada. */
export function trocarTemaDoPainel(cor: string): Promise<SessaoDto> {
  return clienteApi.chamar<SessaoDto>('/auth/tema', { metodo: 'PUT', corpo: { cor } })
}
