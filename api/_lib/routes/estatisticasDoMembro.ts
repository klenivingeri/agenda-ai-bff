import { ErroHttp } from '../http/ErroHttp.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ContextoDaRota, ExecutorDeRota } from '../http/roteador.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { estatisticasDoMembro } from '../services/estatisticasDoMembro.ts'
import { autorizarPagina } from './autorizacao.ts'
import { VALIDADE_DAS_ESTATISTICAS_MS } from './validadeDasEstatisticas.ts'

/** Estatísticas de `membroId`, guardadas por barbearia: cada membro tem a sua chave. */
async function estatisticasEmCache(contexto: ContextoDaRota, repositorios: Repositorios, tenant: string, membroId: string): Promise<Response> {
  return respostaJson(await contexto.leituras.obter(tenant, 'estatisticas', `membro|${membroId}`, VALIDADE_DAS_ESTATISTICAS_MS, () => estatisticasDoMembro(repositorios, tenant, membroId, new Date())))
}

/** GET /painel/equipe/:id/estatisticas: atendimentos concluídos de um membro, dia a dia nos últimos meses. Só o admin, como a equipe. */
export const consultarEstatisticasDoMembro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  const id = contexto.parametros.id ?? ''
  if (!(await repositorios.equipe.buscarPorId(membro.tenant, id))) {
    throw new ErroHttp(404, 'NAO_ENCONTRADO', `Membro da equipe não encontrado (recebido: ${JSON.stringify(id)}). Esperado: id de um membro desta barbearia.`)
  }
  return estatisticasEmCache(contexto, repositorios, membro.tenant, id)
}

/** GET /painel/perfil/estatisticas: os atendimentos concluídos de quem está logado (o barbeiro vê só os dele). */
export const consultarMinhasEstatisticas: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'perfil')
  return estatisticasEmCache(contexto, repositorios, membro.tenant, membro._id.toHexString())
}
