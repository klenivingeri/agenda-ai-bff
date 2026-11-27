import type { ConfiguracaoDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'

const MS_POR_MINUTO = 60_000

/**
 * Prazo opcional de liberação (docs/explore.md, 2.6): agendamento ainda sem contato confirmado depois de `prazoLiberacaoMin`
 * vira `CANCELLED` e o horário volta para a agenda. Não há job agendado: quem lê a agenda ou os horários chama isto
 * antes (decisão da proposta, seção 5). Prazo 0 = nunca libera sozinho.
 */
export async function liberarHorariosSemContato(tenant: string, configuracao: ConfiguracaoDoc, agora: Date, repositorios: Repositorios): Promise<void> {
  if (configuracao.prazoLiberacaoMin <= 0) return
  const limite = new Date(agora.getTime() - configuracao.prazoLiberacaoMin * MS_POR_MINUTO)
  await repositorios.agenda.cancelarSemContatoCriadosAntes(tenant, limite)
}
