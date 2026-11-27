import { STATUS_QUE_OCUPAM_AGENDA, type AgendamentoDto, type StatusAgendamento } from '../../../../shared/contracts.ts'
import { descreverInstante } from '@/lib/dias.ts'

type VarianteDoSelo = 'neutro' | 'alerta' | 'sucesso' | 'perigo'

/** Como cada status aparece para o cliente (docs/explore.md, 2.5 e 2.6). */
export const APRESENTACAO_DO_STATUS: Record<StatusAgendamento, { rotulo: string; variante: VarianteDoSelo }> = {
  AWAITING_CONTACT: { rotulo: 'Aguardando confirmação', variante: 'alerta' },
  PENDING_APPROVAL: { rotulo: 'Aguardando confirmação', variante: 'alerta' },
  CONFIRMED: { rotulo: 'Confirmado', variante: 'sucesso' },
  COMPLETED: { rotulo: 'Concluído', variante: 'neutro' },
  CANCELLED: { rotulo: 'Cancelado', variante: 'perigo' },
  NO_SHOW: { rotulo: 'Não compareceu', variante: 'perigo' },
}

/** Ainda segura horário na agenda: dá para cancelar e pedir confirmação. */
export const estaAtivo = (agendamento: Pick<AgendamentoDto, 'status'>): boolean => STATUS_QUE_OCUPAM_AGENDA.includes(agendamento.status)

/** Aviso da primeira vez: o contato ainda não foi confirmado e o cliente deve mandar a mensagem no WhatsApp. */
export const precisaDoWhatsapp = (agendamento: AgendamentoDto): boolean => estaAtivo(agendamento) && !agendamento.contatoConfirmado

/** Próximos: ativos que ainda não terminaram. Histórico: o resto (concluídos, cancelados, faltas e já passados). */
export function separarAgendamentos(agendamentos: readonly AgendamentoDto[], agora: Date): { proximos: AgendamentoDto[]; historico: AgendamentoDto[] } {
  const ehProximo = (agendamento: AgendamentoDto): boolean => estaAtivo(agendamento) && new Date(agendamento.fim) > agora
  const proximos = agendamentos.filter(ehProximo).sort((a, b) => a.inicio.localeCompare(b.inicio))
  return { proximos, historico: agendamentos.filter((agendamento) => !ehProximo(agendamento)) }
}

/**
 * Mensagem já preenchida para o WhatsApp da barbearia: nome (se houver), dia e hora, serviços e o código curto,
 * que o barbeiro usa para achar o agendamento (docs/explore.md, 2.6).
 */
export function textoDoWhatsapp(agendamento: AgendamentoDto, fuso: string, nome: string | null): string {
  const servicos = agendamento.blocos.flatMap((bloco) => bloco.servicos.map((servico) => servico.nome)).join(', ')
  const quem = nome ? `Sou ${nome}. ` : ''
  return `Olá! ${quem}Agendei ${descreverInstante(agendamento.inicio, fuso)} (${servicos}). Código do agendamento: ${agendamento.codigo}.`
}
