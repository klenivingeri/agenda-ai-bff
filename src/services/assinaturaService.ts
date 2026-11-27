import type { AssinaturaDoPainelDto, SolicitacaoDePlanoPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Assinatura da barbearia e a chave Pix para pagar. Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarAssinatura(): Promise<AssinaturaDoPainelDto> {
  return clienteApi.chamar<AssinaturaDoPainelDto>('/painel/assinatura')
}

/** Pede ao dono do sistema um plano com `funcionarios` funcionários liberados. A troca em si é feita por ele. */
export function solicitarPlano(funcionarios: number): Promise<AssinaturaDoPainelDto> {
  const corpo: SolicitacaoDePlanoPedidoDto = { funcionarios }
  return clienteApi.chamar<AssinaturaDoPainelDto>('/painel/assinatura/solicitacao', { metodo: 'POST', corpo })
}

/** Desiste do pedido em andamento; também libera a ativação de funcionários travada por um pedido de descida. */
export function cancelarSolicitacaoDePlano(): Promise<AssinaturaDoPainelDto> {
  return clienteApi.chamar<AssinaturaDoPainelDto>('/painel/assinatura/solicitacao', { metodo: 'DELETE' })
}
