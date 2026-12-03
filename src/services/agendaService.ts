import type { AcaoDoAgendamento, AcaoDoAgendamentoRespostaDto, AgendaDoPainelDto,AgendamentosDaEquipePedidoDto, AgendamentosDaEquipeRespostaDto, BloqueioPedidoDto, EdicaoDeAgendamentoPedidoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'

/** Agendamentos de `dias` dias a partir de `data` ("AAAA-MM-DD" no fuso da barbearia), com as ações que o usuário logado pode fazer. */
export function buscarAgenda(data: string, dias: number): Promise<AgendaDoPainelDto> {
  return clienteApi.chamar<AgendaDoPainelDto>(`/painel/agenda?data=${encodeURIComponent(data)}&dias=${dias}`)
}

/** Admin e gerente agendam pessoas em qualquer dia e horário (evento, grupo): cada uma vira um agendamento já confirmado. */
export function agendarPelaEquipe(pedido: AgendamentosDaEquipePedidoDto): Promise<AgendamentosDaEquipeRespostaDto> {
  return clienteApi.chamar<AgendamentosDaEquipeRespostaDto>('/painel/agendamentos', { metodo: 'POST', corpo: pedido })
}

/** Admin e gerente mudam dia, horário, barbeiro e serviços de um agendamento que ainda ocupa a agenda. */
export function editarAgendamentoDaEquipe(codigo: string, pedido: EdicaoDeAgendamentoPedidoDto): Promise<{ codigo: string }> {
  return clienteApi.chamar<{ codigo: string }>(`/painel/agendamentos/${encodeURIComponent(codigo)}`, { metodo: 'PUT', corpo: pedido })
}

/** A resposta traz o agendamento no novo status e as pendências de agora: a Agenda se ajusta sem buscar tudo de novo. */
export function agirNoAgendamento(codigo: string, acao: AcaoDoAgendamento): Promise<AcaoDoAgendamentoRespostaDto> {
  return clienteApi.chamar<AcaoDoAgendamentoRespostaDto>(`/painel/agendamentos/${encodeURIComponent(codigo)}/acao`, { metodo: 'POST', corpo: { acao } })
}

/** Bloqueia a hora cheia ("HH:00") de um dia para um barbeiro (emergência). Sem `barbeiroId`, vale quem está logado. */
export function bloquearHorario(pedido: BloqueioPedidoDto): Promise<{ codigo: string }> {
  return clienteApi.chamar<{ codigo: string }>('/painel/bloqueios', { metodo: 'POST', corpo: pedido })
}

export function desbloquearHorario(codigo: string): Promise<{ codigo: string }> {
  return clienteApi.chamar<{ codigo: string }>(`/painel/bloqueios/${encodeURIComponent(codigo)}`, { metodo: 'DELETE' })
}
