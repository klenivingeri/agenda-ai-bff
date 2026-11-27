import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { listarHorariosLivres } from '../services/horariosLivres.ts'
import { resolverTenantPublico } from '../services/tenant.ts'
import { lerPedidoDeHorarios } from '../services/validacaoHorarios.ts'

/** GET /horarios?duracao=50&barbeiro=<id>: horários livres de Hoje e dos 6 dias seguintes. Público: só o tenant do cabeçalho. */
export const consultarHorariosLivres: ExecutorDeRota = async ({ requisicao, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const pedido = lerPedidoDeHorarios(new URL(requisicao.url).searchParams)
  return respostaJson(await listarHorariosLivres(tenant, pedido, new Date(), repositorios))
}
