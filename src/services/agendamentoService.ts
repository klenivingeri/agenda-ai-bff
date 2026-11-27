import type { AgendamentoDto, PedidoAgendamentoDto } from '../../shared/contracts.ts'
import { obterIdDoNavegador } from '@/lib/clienteDoNavegador.ts'
import { clienteApi } from './apiClient.ts'
import { storage } from './storageService.ts'

/** Todas as chamadas levam o ID do navegador: é ele que dá acesso ao próprio agendamento. */
const doNavegador = () => ({ clienteId: obterIdDoNavegador(storage) })

export function criarAgendamento(pedido: PedidoAgendamentoDto): Promise<AgendamentoDto> {
  return clienteApi.chamar<AgendamentoDto>('/agendamentos', { metodo: 'POST', corpo: pedido, ...doNavegador() })
}

export function buscarAgendamento(codigo: string): Promise<AgendamentoDto> {
  return clienteApi.chamar<AgendamentoDto>(`/agendamentos/${encodeURIComponent(codigo)}`, doNavegador())
}

export function listarMeusAgendamentos(): Promise<AgendamentoDto[]> {
  return clienteApi.chamar<AgendamentoDto[]>('/agendamentos', doNavegador())
}

export function cancelarAgendamento(codigo: string): Promise<AgendamentoDto> {
  return clienteApi.chamar<AgendamentoDto>(`/agendamentos/${encodeURIComponent(codigo)}/cancelar`, { metodo: 'POST', corpo: {}, ...doNavegador() })
}
