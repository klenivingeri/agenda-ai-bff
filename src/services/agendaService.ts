import type { AcaoDoAgendamento, AgendaDoPainelDto, AgendamentoPainelDto, AgendamentosDaEquipePedidoDto, AgendamentosDaEquipeRespostaDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Agendamentos de `dias` dias a partir de `data` ("AAAA-MM-DD" no fuso da barbearia), com as ações que o usuário logado pode fazer. */
export function buscarAgenda(data: string, dias: number): Promise<AgendaDoPainelDto> {
  return clienteApi.chamar<AgendaDoPainelDto>(`/painel/agenda?data=${encodeURIComponent(data)}&dias=${dias}`)
}

/** Admin e gerente agendam pessoas em qualquer dia e horário (evento, grupo): cada uma vira um agendamento já confirmado. */
export function agendarPelaEquipe(pedido: AgendamentosDaEquipePedidoDto): Promise<AgendamentosDaEquipeRespostaDto> {
  return clienteApi.chamar<AgendamentosDaEquipeRespostaDto>('/painel/agendamentos', { metodo: 'POST', corpo: pedido })
}

export function agirNoAgendamento(codigo: string, acao: AcaoDoAgendamento): Promise<AgendamentoPainelDto> {
  return clienteApi.chamar<AgendamentoPainelDto>(`/painel/agendamentos/${encodeURIComponent(codigo)}/acao`, { metodo: 'POST', corpo: { acao } })
}
