import { PLANOS_DA_ASSINATURA, mensalidadeEmCentavos, usuariosDoPlano } from '../../../shared/assinatura.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { AssinaturaDoc, BarbeariaDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { contarFuncionariosAtivos, resolverValores } from './assinaturaAdmin.ts'
import type { ApiDeAssinaturas, AssinaturaNoMercadoPago } from './mercadoPago.ts'
import { tenantValido } from './tenant.ts'

/** Os ids do Mercado Pago são hexadecimais; o formato é conferido porque o valor vai para o caminho de uma URL. */
const FORMATO_DO_ID = /^[A-Za-z0-9_-]{1,64}$/
const FORMATO_DA_REFERENCIA = /^([a-z0-9-]{1,63}):(\d{1,3})$/
const UM_DIA_EM_MS = 24 * 60 * 60 * 1000

const meiaNoiteUtc = (data: Date): Date => new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate()))
const diaAnterior = (data: Date): Date => new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate() - 1))

/** O `external_reference` da assinatura: liga a cobrança do Mercado Pago à barbearia e ao plano. `montarReferencia('casa', 1)` é `'casa:1'`. */
export const montarReferencia = (tenant: string, funcionarios: number): string => `${tenant}:${funcionarios}`

export interface ReferenciaDaAssinatura {
  tenant: string
  funcionarios: number
}

/** Lê a referência; `null` para o que não é nosso (outro sistema na mesma conta), tenant inválido ou plano que não existe. */
export function lerReferencia(referencia: string | null): ReferenciaDaAssinatura | null {
  const partes = FORMATO_DA_REFERENCIA.exec(referencia ?? '')
  if (!partes) return null
  const [tenant, funcionarios] = [partes[1]!, Number(partes[2])]
  return tenantValido(tenant) && PLANOS_DA_ASSINATURA.some((plano) => plano.funcionarios === funcionarios) ? { tenant, funcionarios } : null
}

const identificar = (remota: AssinaturaNoMercadoPago) => ({ preapprovalId: remota.id, status: remota.status })
const estaVinculada = (atual: AssinaturaDoc | undefined, remota: AssinaturaNoMercadoPago): boolean => atual?.mercadoPago?.preapprovalId === remota.id

/** Assinatura paga: libera o plano até o dia anterior à próxima cobrança. Quem já estava vinculada mantém o `inicio`. */
function comPagamento(atual: AssinaturaDoc | undefined, remota: AssinaturaNoMercadoPago, proximoPagamento: Date, funcionarios: number): AssinaturaDoc {
  return {
    ...atual,
    periodo: 'mensal',
    inicio: estaVinculada(atual, remota) && atual ? atual.inicio : meiaNoiteUtc(remota.iniciadaEm),
    validaAte: diaAnterior(proximoPagamento),
    funcionariosPermitidos: funcionarios,
    mercadoPago: identificar(remota),
  }
}

/**
 * O que a assinatura do Mercado Pago muda na barbearia. Autorizada e com próxima cobrança: renova o prazo. Pausada, cancelada ou pendente: só registra
 * o estado, porque o que já foi pago continua valendo até `validaAte`. `null` quando não há o que gravar (assinatura nova que ainda não foi paga).
 */
function proximaAssinatura(atual: AssinaturaDoc | undefined, remota: AssinaturaNoMercadoPago, funcionarios: number): AssinaturaDoc | null {
  const cobrando = remota.status === 'authorized' ? remota.proximoPagamento : null
  if (cobrando) return comPagamento(atual, remota, cobrando, funcionarios)
  return estaVinculada(atual, remota) && atual ? { ...atual, mercadoPago: identificar(remota) } : null
}

/** Quem já está ligada à assinatura mantém as vagas gravadas (a troca de plano muda na hora); a primeira ligação vale a referência. */
const funcionariosDaAssinatura = (atual: AssinaturaDoc | undefined, remota: AssinaturaNoMercadoPago, referencia: ReferenciaDaAssinatura | null): number | undefined =>
  (estaVinculada(atual, remota) ? atual?.funcionariosPermitidos : undefined) ?? referencia?.funcionarios

/** Assinatura mais antiga que a ligada hoje: é a que foi trocada, e o aviso atrasado dela não pode desfazer a troca. */
const ehAnteriorAoVinculo = (atual: AssinaturaDoc | undefined, remota: AssinaturaNoMercadoPago): boolean =>
  atual?.mercadoPago !== undefined && !estaVinculada(atual, remota) && meiaNoiteUtc(remota.iniciadaEm) < atual.inicio

/** Grava o que a assinatura muda e, se ela assumiu o lugar de outra, cancela a antiga para não cobrar duas vezes. `false` quando não havia o que gravar. */
async function gravar(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, barbearia: BarbeariaDoc, remota: AssinaturaNoMercadoPago, funcionarios: number): Promise<boolean> {
  if (ehAnteriorAoVinculo(barbearia.assinatura, remota)) return false
  const assinatura = proximaAssinatura(barbearia.assinatura, remota, funcionarios)
  if (!assinatura) return false
  const antigaId = barbearia.assinatura?.mercadoPago?.preapprovalId
  await repositorios.barbearias.gravarAssinatura(barbearia.tenant, assinatura)
  if (antigaId && antigaId !== remota.id) await mercadoPago.cancelarAssinatura(antigaId)
  return true
}

function exigirIdValido(id: unknown): string {
  if (typeof id === 'string' && FORMATO_DO_ID.test(id)) return id
  throw new ErroHttp(400, 'ASSINATURA_INVALIDA', `Id da assinatura inválido (recebido: ${JSON.stringify(id)}). Esperado: o preapproval_id devolvido pelo Mercado Pago.`)
}

/** De quem é a assinatura: de quem já a usa ou, na primeira vez, da barbearia que a referência aponta. Outro tenant é 409; sem dono, 422. */
function exigirDonoDaAssinatura(remota: AssinaturaNoMercadoPago, dono: BarbeariaDoc | null, referencia: ReferenciaDaAssinatura | null, tenant: string): void {
  const dela = dono?.tenant ?? referencia?.tenant
  if (dela === tenant) return
  if (dela) throw new ErroHttp(409, 'ASSINATURA_DE_OUTRA_BARBEARIA', 'Esta assinatura já está ligada a outra barbearia.')
  throw new ErroHttp(422, 'ASSINATURA_DESCONHECIDA', `A assinatura ${remota.id} não foi criada pela Eniv (referência ${JSON.stringify(remota.externalReference)}).`)
}

/**
 * Volta do checkout: confirma que a assinatura (`preapproval_id` da URL) é desta barbearia e libera o plano. O tenant vem da sessão e tem de bater com a
 * referência gravada na criação (ou com a barbearia que já usa a assinatura). Repetir a chamada só sincroniza de novo; o webhook faz o mesmo sem navegador.
 */
export async function vincularAssinatura(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, tenant: string, preapprovalId: unknown): Promise<void> {
  const id = exigirIdValido(preapprovalId)
  const [remota, dono, barbearia] = await Promise.all([mercadoPago.buscarAssinatura(id), repositorios.barbearias.buscarPorAssinaturaDoMercadoPago(id), repositorios.barbearias.buscarAtiva(tenant)])
  if (!remota) throw new ErroHttp(404, 'ASSINATURA_NAO_ENCONTRADA', `Assinatura ${id} não existe no Mercado Pago.`)
  if (!barbearia) throw new ErroHttp(404, 'BARBEARIA_NAO_ENCONTRADA', `Barbearia ${JSON.stringify(tenant)} não encontrada.`)
  const referencia = lerReferencia(remota.externalReference)
  exigirDonoDaAssinatura(remota, dono, referencia, tenant)
  const funcionarios = funcionariosDaAssinatura(barbearia.assinatura, remota, referencia)
  if (funcionarios !== undefined && (await gravar(repositorios, mercadoPago, barbearia, remota, funcionarios))) return
  throw new ErroHttp(409, 'ASSINATURA_NAO_AUTORIZADA', `A assinatura está "${remota.status}" no Mercado Pago. Conclua o pagamento no checkout e volte aqui.`)
}

/** Consulta a assinatura no Mercado Pago e grava o que mudou na barbearia dela (pela ligação já gravada ou, na primeira vez, pela referência). */
async function sincronizar(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, preapprovalId: string): Promise<void> {
  const remota = await mercadoPago.buscarAssinatura(preapprovalId)
  if (!remota) return
  const referencia = lerReferencia(remota.externalReference)
  const barbearia = (await repositorios.barbearias.buscarPorAssinaturaDoMercadoPago(preapprovalId)) ?? (referencia ? await repositorios.barbearias.buscarAtiva(referencia.tenant) : null)
  const funcionarios = barbearia ? funcionariosDaAssinatura(barbearia.assinatura, remota, referencia) : undefined
  if (barbearia && funcionarios !== undefined) await gravar(repositorios, mercadoPago, barbearia, remota, funcionarios)
}

/** O id da assinatura a que a notificação se refere; `null` para tipos que não interessam ou id fora do formato. */
async function assinaturaDaNotificacao(mercadoPago: ApiDeAssinaturas, tipo: string | null, id: string | null): Promise<string | null> {
  if (!id || !FORMATO_DO_ID.test(id)) return null
  if (tipo === 'subscription_preapproval') return id
  if (tipo === 'subscription_authorized_payment') return mercadoPago.buscarAssinaturaDaCobranca(id)
  return null
}

/**
 * Webhook do Mercado Pago: a fonte da verdade (ativação, renovação, cobrança que falhou, pausa e cancelamento). A notificação só diz qual assinatura
 * mudou; o estado vem de uma consulta ao próprio Mercado Pago, então um aviso forjado não consegue liberar nada. Assinatura sem referência nossa
 * (outro sistema na mesma conta) é ignorada.
 */
export async function receberNotificacao(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, tipo: string | null, id: string | null): Promise<void> {
  const preapprovalId = await assinaturaDaNotificacao(mercadoPago, tipo, id)
  if (preapprovalId) await sincronizar(repositorios, mercadoPago, preapprovalId)
}

/**
 * Rede de segurança do webhook perdido: quem tem assinatura ligada e prazo vencido (ou ligação pendente) consulta o Mercado Pago uma vez ao abrir a
 * página. Quem está em dia nunca dispara consulta; falha do Mercado Pago não derruba a página.
 */
export async function conferirAssinatura(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas | undefined, tenant: string): Promise<void> {
  const assinatura = (await repositorios.barbearias.buscarAtiva(tenant))?.assinatura
  const vinculo = assinatura?.mercadoPago
  if (!mercadoPago || !assinatura || !vinculo) return
  const vencida = assinatura.validaAte.getTime() + UM_DIA_EM_MS <= Date.now()
  if (!vencida && vinculo.status !== 'pending') return
  await sincronizar(repositorios, mercadoPago, vinculo.preapprovalId).catch((erro: unknown) => {
    if (!(erro instanceof ErroHttp)) throw erro
  })
}

export interface PedidoParaAssinar {
  tenant: string
  /** E-mail do admin logado: é o pagador da assinatura. */
  email: string
  funcionarios: unknown
  backUrl: string
}

/** Já autorizada, a assinatura muda de valor no lugar (sem checkout novo e sem cobrança dupla). `false` se não há o que atualizar ou o Mercado Pago recusou: aí vale criar outra. */
async function trocarNaMesmaAssinatura(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, barbearia: BarbeariaDoc, valorCentavos: number, funcionarios: number): Promise<boolean> {
  const { assinatura } = barbearia
  if (assinatura?.mercadoPago?.status !== 'authorized') return false
  const externalReference = montarReferencia(barbearia.tenant, funcionarios)
  const atualizou = await mercadoPago.atualizarAssinatura(assinatura.mercadoPago.preapprovalId, { valorCentavos, externalReference }).then(
    () => true,
    (erro: unknown) => {
      if (erro instanceof ErroHttp) return false
      throw erro
    },
  )
  if (atualizou) await repositorios.barbearias.gravarAssinatura(barbearia.tenant, { ...assinatura, funcionariosPermitidos: funcionarios })
  return atualizou
}

/**
 * Admin escolheu um plano. Devolve o `checkoutUrl` da assinatura nova, ou `null` quando a assinatura que já cobre a barbearia foi só atualizada.
 * Não aceita plano com menos vagas que os funcionários ativos. Se o Mercado Pago recusar a atualização, cria outra assinatura: a antiga só é
 * cancelada quando a nova for autorizada (`gravar`).
 */
export async function iniciarAssinatura(repositorios: Repositorios, mercadoPago: ApiDeAssinaturas, pedido: PedidoParaAssinar): Promise<{ checkoutUrl: string | null }> {
  const plano = PLANOS_DA_ASSINATURA.find((item) => item.funcionarios === pedido.funcionarios)
  if (!plano) throw new ErroHttp(400, 'PLANO_INVALIDO', `Plano inválido (recebido: ${JSON.stringify(pedido.funcionarios)}). Esperado: um de ${PLANOS_DA_ASSINATURA.map((item) => item.funcionarios).join(', ')} funcionários.`)
  const [barbearia, equipe, cobranca] = await Promise.all([repositorios.barbearias.buscarAtiva(pedido.tenant), repositorios.equipe.listar(pedido.tenant), repositorios.sistema.lerCobranca()])
  if (!barbearia) throw new ErroHttp(404, 'BARBEARIA_NAO_ENCONTRADA', `Barbearia ${JSON.stringify(pedido.tenant)} não encontrada.`)
  const ativos = contarFuncionariosAtivos(equipe)
  if (plano.funcionarios < ativos) throw new ErroHttp(409, 'FUNCIONARIOS_ACIMA_DO_PLANO', `O plano ${plano.nome} libera ${plano.funcionarios} funcionário(s) e há ${ativos} ativo(s). Desative alguém antes de trocar.`)
  const valorCentavos = mensalidadeEmCentavos(plano.funcionarios, resolverValores(cobranca.valoresPadrao))
  if (await trocarNaMesmaAssinatura(repositorios, mercadoPago, barbearia, valorCentavos, plano.funcionarios)) return { checkoutUrl: null }
  const criada = await mercadoPago.criarAssinatura({ titulo: `${plano.nome} - ${usuariosDoPlano(plano.funcionarios)}`, valorCentavos, externalReference: montarReferencia(pedido.tenant, plano.funcionarios), backUrl: pedido.backUrl, payerEmail: pedido.email })
  return { checkoutUrl: criada.checkoutUrl }
}
