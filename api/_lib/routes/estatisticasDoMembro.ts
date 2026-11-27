import { ErroHttp } from '../http/ErroHttp.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { estatisticasDoMembro } from '../services/estatisticasDoMembro.ts'
import { autorizarPagina } from './autorizacao.ts'

/** GET /painel/equipe/:id/estatisticas: atendimentos concluídos de um membro, dia a dia nos últimos meses. Só o admin, como a equipe. */
export const consultarEstatisticasDoMembro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  const id = contexto.parametros.id ?? ''
  if (!(await repositorios.equipe.buscarPorId(membro.tenant, id))) {
    throw new ErroHttp(404, 'NAO_ENCONTRADO', `Membro da equipe não encontrado (recebido: ${JSON.stringify(id)}). Esperado: id de um membro desta barbearia.`)
  }
  return respostaJson(await estatisticasDoMembro(repositorios, membro.tenant, id, new Date()))
}

/** GET /painel/perfil/estatisticas: os atendimentos concluídos de quem está logado (o barbeiro vê só os dele). */
export const consultarMinhasEstatisticas: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'perfil')
  return respostaJson(await estatisticasDoMembro(repositorios, membro.tenant, membro._id.toHexString(), new Date()))
}
