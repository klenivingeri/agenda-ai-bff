import type { AssinaturaDoPainelDto, IniciarAssinaturaPedidoDto, IniciarAssinaturaRespostaDto, VinculoDaAssinaturaPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'
import { gravarEsquecendoLeituras } from './leiturasDoPainel.ts'

/** Assinatura da barbearia e os planos para assinar. Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarAssinatura(): Promise<AssinaturaDoPainelDto> {
  return clienteApi.chamar<AssinaturaDoPainelDto>('/painel/assinatura')
}

/** Escolheu um plano: devolve o checkout do Mercado Pago, ou `checkoutUrl: null` quando a assinatura atual só trocou de valor (basta recarregar a página). */
export function iniciarAssinatura(funcionarios: number): Promise<IniciarAssinaturaRespostaDto> {
  const corpo: IniciarAssinaturaPedidoDto = { funcionarios }
  return gravarEsquecendoLeituras(() => clienteApi.chamar<IniciarAssinaturaRespostaDto>('/painel/assinatura/iniciar', { metodo: 'POST', corpo }))
}

/** Depois do checkout do Mercado Pago: liga a assinatura (`preapproval_id` da URL de retorno) a esta barbearia e libera o plano. */
export function vincularAssinatura(preapprovalId: string): Promise<AssinaturaDoPainelDto> {
  const corpo: VinculoDaAssinaturaPedidoDto = { preapprovalId }
  return gravarEsquecendoLeituras(() => clienteApi.chamar<AssinaturaDoPainelDto>('/painel/assinatura/vinculo', { metodo: 'POST', corpo }))
}
