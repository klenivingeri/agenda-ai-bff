import { STATUS_QUE_OCUPAM_AGENDA, type AgendamentoDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { consultarAgendamento } from './consultarAgendamento.ts'

/**
 * O cliente cancela o próprio agendamento inteiro (docs/explore.md, 2.2.1). Só vale enquanto ele ainda ocupa a agenda;
 * a troca é condicional ao status atual, então um "Aceitar" simultâneo do painel não é atropelado em silêncio.
 */
export async function cancelarAgendamento(tenant: string, clienteId: string, codigo: string, repositorios: Repositorios): Promise<AgendamentoDto> {
  const atual = await consultarAgendamento(tenant, clienteId, codigo, repositorios)
  const documento = await repositorios.agenda.buscarPorCodigo(tenant, atual.codigo)
  if (!documento || !STATUS_QUE_OCUPAM_AGENDA.includes(documento.status)) {
    throw new ErroHttp(409, 'STATUS_NAO_PERMITE', `Agendamento com status ${atual.status} (recebido). Esperado: aguardando contato, aguardando aprovação ou confirmado.`)
  }
  const trocou = await repositorios.agenda.atualizarStatus(tenant, documento._id, STATUS_QUE_OCUPAM_AGENDA, 'CANCELLED')
  if (!trocou) throw new ErroHttp(409, 'STATUS_MUDOU', 'O agendamento mudou enquanto você cancelava. Atualize a tela e tente de novo.')
  return consultarAgendamento(tenant, clienteId, codigo, repositorios)
}
