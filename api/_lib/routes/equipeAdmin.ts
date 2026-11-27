import { lerCorpoJson } from '../http/corpo.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { exigirVagaDeFuncionario } from '../services/assinaturaAdmin.ts'
import { atualizarMembro, criarMembro, redefinirSenha } from '../services/equipeAdmin.ts'
import { buscarConfiguracaoDoTenant } from '../services/configuracaoAdmin.ts'
import { paraMembroAdminDto } from '../services/mapeadores.ts'
import { lerMembroEdicao, lerMembroNovo, lerRedefinicaoDeSenha } from '../services/validacaoEquipe.ts'
import { autorizarPagina } from './autorizacao.ts'

async function funcionamentoDoTenant(repositorios: Repositorios, tenant: string) {
  return (await buscarConfiguracaoDoTenant(repositorios.configuracoes, tenant)).funcionamento
}

/** GET /painel/equipe: todos os membros, ativos ou não. Só o admin. */
export const consultarEquipe: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  return respostaJson((await repositorios.equipe.listar(membro.tenant)).map(paraMembroAdminDto))
}

/** POST /painel/equipe */
export const incluirMembro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  const pedido = lerMembroNovo(await lerCorpoJson(contexto.requisicao))
  await exigirVagaDeFuncionario(repositorios, membro.tenant, pedido)
  return respostaJson(paraMembroAdminDto(await criarMembro(repositorios.equipe, membro.tenant, pedido, await funcionamentoDoTenant(repositorios, membro.tenant))), 201)
}

/** PUT /painel/equipe/:id */
export const editarMembro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  const pedido = lerMembroEdicao(await lerCorpoJson(contexto.requisicao))
  await exigirVagaDeFuncionario(repositorios, membro.tenant, pedido, (await repositorios.equipe.buscarPorId(membro.tenant, contexto.parametros.id ?? '')) ?? undefined)
  return respostaJson(paraMembroAdminDto(await atualizarMembro(repositorios.equipe, membro, contexto.parametros.id ?? '', pedido, await funcionamentoDoTenant(repositorios, membro.tenant))))
}

/** POST /painel/equipe/:id/senha */
export const redefinirSenhaDoMembro: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'equipe')
  const { novaSenha } = lerRedefinicaoDeSenha(await lerCorpoJson(contexto.requisicao))
  await redefinirSenha(repositorios.equipe, membro.tenant, contexto.parametros.id ?? '', novaSenha)
  return respostaJson({ ok: true })
}
