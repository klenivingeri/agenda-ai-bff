import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { estatisticasDeServicos } from '../services/estatisticasDeServicos.ts'
import { autorizarPagina } from './autorizacao.ts'

/** GET /painel/servicos/estatisticas: ranking e frequência dos serviços concluídos (dia a dia nos últimos meses, por mês nos anteriores). Só o admin, como o catálogo. */
export const consultarEstatisticasDeServicos: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'servicos')
  return respostaJson(await estatisticasDeServicos(repositorios, membro.tenant, new Date()))
}
