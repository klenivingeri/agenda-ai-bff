import { lerCorpoJson } from '../http/corpo.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ContextoDaRota, ExecutorDeRota } from '../http/roteador.ts'
import type { IniciarAssinaturaPedidoDto, IniciarAssinaturaRespostaDto } from '../../../shared/contracts.ts'
import { requisicaoEhSegura } from '../http/cookies.ts'
import { buscarAssinaturaDoPainel } from '../services/assinaturaAdmin.ts'
import { conferirAssinatura, iniciarAssinatura, vincularAssinatura } from '../services/assinaturaMercadoPago.ts'
import type { ApiDeAssinaturas } from '../services/mercadoPago.ts'
import { autorizarPagina } from './autorizacao.ts'

/** Sem token do Mercado Pago no ambiente não há como consultar a assinatura: 503, e o resto da API segue normal. */
export function exigirMercadoPago(contexto: ContextoDaRota): ApiDeAssinaturas {
  if (contexto.mercadoPago) return contexto.mercadoPago
  throw new ErroHttp(503, 'MERCADO_PAGO_INDISPONIVEL', 'Mercado Pago não configurado (COOKIE_SECRET_MERCADOPAGO ausente no ambiente). Esperado: access token do Mercado Pago.')
}

/** GET /painel/assinatura: plano atual, validade, vagas de funcionário e os planos para assinar. Só o admin. */
export const consultarAssinatura: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  await conferirAssinatura(repositorios, contexto.mercadoPago, membro.tenant)
  return respostaJson(await buscarAssinaturaDoPainel(repositorios, membro.tenant))
}

/**
 * Para onde o Mercado Pago devolve o admin: a página de retorno no host por onde ele está usando o painel (cada barbearia tem o seu).
 * `MERCADOPAGO_BACK_URL_BASE` troca a origem no desenvolvimento, porque o Mercado Pago só aceita URL pública em https.
 */
function urlDeRetorno({ requisicao, ambiente }: ContextoDaRota): string {
  const host = requisicao.headers.get('host') ?? new URL(requisicao.url).host
  const origem = ambiente.mercadoPagoBackUrlBase ?? `${requisicaoEhSegura(requisicao) ? 'https' : 'http'}://${host}`
  return `${origem}/painel/assinatura/retorno`
}

/** POST /painel/assinatura/iniciar: o admin escolheu um plano. Devolve o checkout do Mercado Pago, ou `null` se a assinatura atual só trocou de valor. */
export const iniciarAssinaturaDoMercadoPago: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  const { funcionarios } = (await lerCorpoJson(contexto.requisicao)) as Partial<IniciarAssinaturaPedidoDto>
  const pedido = { tenant: membro.tenant, email: contexto.ambiente.mercadoPagoEmailPagador ?? membro.email, funcionarios, backUrl: urlDeRetorno(contexto) }
  const resposta: IniciarAssinaturaRespostaDto = await iniciarAssinatura(repositorios, exigirMercadoPago(contexto), pedido)
  return respostaJson(resposta, 201)
}

/** POST /painel/assinatura/vinculo: o admin volta do checkout do Mercado Pago e a assinatura passa a pagar esta barbearia. */
export const vincularAssinaturaDoMercadoPago: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'assinatura')
  const { preapprovalId } = await lerCorpoJson(contexto.requisicao)
  await vincularAssinatura(repositorios, exigirMercadoPago(contexto), membro.tenant, preapprovalId)
  return respostaJson(await buscarAssinaturaDoPainel(repositorios, membro.tenant), 201)
}
