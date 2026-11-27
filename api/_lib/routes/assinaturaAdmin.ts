import { lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { buscarAssinaturaDoPainel, cancelarSolicitacaoDoPainel, solicitarPlanoDoPainel } from '../services/assinaturaAdmin.ts'
import { autorizarPagina } from './autorizacao.ts'

/** GET /painel/assinatura: valores, validade, vagas de funcionário e chave Pix. Só o admin. */
export const consultarAssinatura: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  return respostaJson(await buscarAssinaturaDoPainel(repositorios, membro.tenant))
}

/** POST /painel/assinatura/solicitacao: o admin pede para subir de plano; o dono do sistema faz a troca. */
export const solicitarPlano: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  const { funcionarios } = (await lerCorpoJson(contexto.requisicao)) as { funcionarios?: unknown }
  await solicitarPlanoDoPainel(repositorios, membro.tenant, funcionarios)
  return respostaJson(await buscarAssinaturaDoPainel(repositorios, membro.tenant), 201)
}

/** DELETE /painel/assinatura/solicitacao: o admin desiste do pedido em andamento. */
export const cancelarSolicitacao: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  await cancelarSolicitacaoDoPainel(repositorios, membro.tenant)
  return respostaJson(await buscarAssinaturaDoPainel(repositorios, membro.tenant))
}
