import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { listarHorariosLivres } from '../services/horariosLivres.ts'
import { resolverTenantPublico } from '../services/tenant.ts'
import { lerPedidoDeHorarios } from '../services/validacaoHorarios.ts'

/** GET /horarios?duracao=50&barbeiro=<id>: horários livres de Hoje e dos 6 dias seguintes. Público: só o tenant do cabeçalho. */
/** Quanto os horários livres ficam na memória. Curto de propósito: agendar e cancelar os limpam na hora, e a reserva confere de novo dentro da transação. */
const VALIDADE_DOS_HORARIOS_MS = 10_000

export const consultarHorariosLivres: ExecutorDeRota = async ({ requisicao, obterRepositorios, leituras }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const pedido = lerPedidoDeHorarios(new URL(requisicao.url).searchParams)
  const chave = `horarios|${pedido.duracaoMin}|${pedido.barbeiroId ?? ''}`
  return respostaJson(await leituras.obter(tenant, 'agenda', chave, VALIDADE_DOS_HORARIOS_MS, () => listarHorariosLivres(tenant, pedido, new Date(), repositorios)))
}
