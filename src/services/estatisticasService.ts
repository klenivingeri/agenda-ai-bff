import type { EstatisticasDeServicosDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Ranking e frequência dos serviços concluídos (dia a dia nos últimos meses, por mês nos anteriores). Só o admin; os outros papéis recebem `ErroDeApi` 403. */
export function buscarEstatisticasDeServicos(): Promise<EstatisticasDeServicosDto> {
  return clienteApi.chamar<EstatisticasDeServicosDto>('/painel/servicos/estatisticas')
}

/** Atendimentos concluídos de um membro, dia a dia nos últimos meses (mesmo formato das estatísticas de serviços, sem `meses`). Só o admin. */
export function buscarEstatisticasDoMembro(id: string): Promise<EstatisticasDeServicosDto> {
  return clienteApi.chamar<EstatisticasDeServicosDto>(`/painel/equipe/${encodeURIComponent(id)}/estatisticas`)
}

/** Os atendimentos concluídos de quem está logado, no mesmo formato. */
export function buscarMinhasEstatisticas(): Promise<EstatisticasDeServicosDto> {
  return clienteApi.chamar<EstatisticasDeServicosDto>('/painel/perfil/estatisticas')
}
