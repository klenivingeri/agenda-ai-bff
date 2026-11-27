import { lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { atualizarConfiguracao, buscarConfiguracaoDoTenant } from '../services/configuracaoAdmin.ts'
import { paraConfiguracaoAdminDto } from '../services/mapeadores.ts'
import { lerConfiguracaoPedido } from '../services/validacaoConfiguracao.ts'
import { autorizarPagina } from './autorizacao.ts'

/** GET /painel/configuracao. Só o admin. */
export const consultarConfiguracaoAdmin: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'configuracao')
  return respostaJson(paraConfiguracaoAdminDto(await buscarConfiguracaoDoTenant(repositorios.configuracoes, membro.tenant)))
}

/** PUT /painel/configuracao: substitui todos os campos editáveis. */
export const editarConfiguracao: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'configuracao')
  const pedido = lerConfiguracaoPedido(await lerCorpoJson(contexto.requisicao))
  return respostaJson(paraConfiguracaoAdminDto(await atualizarConfiguracao(repositorios.configuracoes, membro.tenant, pedido)))
}
