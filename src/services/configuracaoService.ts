import type { ConfiguracaoAdminDto, ConfiguracaoPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'
import { gravarEsquecendoLeituras, leiturasDoPainel } from './leiturasDoPainel.ts'

/** Configuração inteira da barbearia. Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarConfiguracaoAdmin(): Promise<ConfiguracaoAdminDto> {
  return leiturasDoPainel.ler('configuracao', () => clienteApi.chamar<ConfiguracaoAdminDto>('/painel/configuracao'))
}

export function salvarConfiguracao(pedido: ConfiguracaoPedidoDto): Promise<ConfiguracaoAdminDto> {
  return gravarEsquecendoLeituras(() => clienteApi.chamar<ConfiguracaoAdminDto>('/painel/configuracao', { metodo: 'PUT', corpo: pedido }))
}
