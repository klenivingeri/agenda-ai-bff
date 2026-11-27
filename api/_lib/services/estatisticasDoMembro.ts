import { MESES_COM_DETALHE_POR_DIA, type EstatisticasDeServicosDto } from '../../../shared/contracts.ts'
import type { AgendamentoDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { atendimentosDe, contarPorDiaEServico, fusoEHoje, listarDoDetalhe, nomesDosServicos, primeiroDiaDoPeriodo } from './estatisticasDeServicos.ts'

/**
 * Atendimentos concluídos de um membro, no mesmo formato das estatísticas de serviços para a tela reaproveitar o painel.
 * Só há detalhe por dia (últimos `MESES_COM_DETALHE_POR_DIA` meses): os resumos mensais guardam o total da barbearia,
 * sem separar por barbeiro, então `meses` vai vazio e `desde` é o início do detalhe.
 * Exemplo: membro sem atendimento concluído nessa janela, `dias` e `servicos` vêm vazios.
 */
export function calcularEstatisticasDoMembro(agendamentos: readonly AgendamentoDoc[], membroId: string, hoje: string, fuso: string): EstatisticasDeServicosDto {
  const desde = primeiroDiaDoPeriodo(hoje, MESES_COM_DETALHE_POR_DIA - 1)
  const atendimentos = atendimentosDe(agendamentos, hoje, fuso).filter((item) => item.barbeiroId === membroId && item.dia >= desde)
  return { hoje, desde, desdeDoDetalhe: desde, servicos: nomesDosServicos(atendimentos), dias: contarPorDiaEServico(atendimentos), meses: [] }
}

/** Lê os agendamentos do detalhe e calcula as estatísticas do membro `membroId` (já conferido como desta barbearia). */
export async function estatisticasDoMembro(repositorios: Repositorios, tenant: string, membroId: string, agora: Date): Promise<EstatisticasDeServicosDto> {
  const { fuso, hoje } = await fusoEHoje(repositorios, tenant, agora)
  return calcularEstatisticasDoMembro(await listarDoDetalhe(repositorios, tenant, hoje, fuso), membroId, hoje, fuso)
}
