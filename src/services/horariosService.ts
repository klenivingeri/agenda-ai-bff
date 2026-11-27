import type { HorariosLivresDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/**
 * Horários livres de Hoje e dos 6 dias seguintes para uma duração total, em minutos.
 * Sem `barbeiroId` vale "qualquer barbeiro".
 */
export function buscarHorariosLivres(duracaoMin: number, barbeiroId: string | null): Promise<HorariosLivresDto> {
  const consulta = new URLSearchParams({ duracao: String(duracaoMin) })
  if (barbeiroId !== null) consulta.set('barbeiro', barbeiroId)
  return clienteApi.chamar<HorariosLivresDto>(`/horarios?${consulta.toString()}`)
}
