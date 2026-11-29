import { ErroHttp } from '../http/ErroHttp.ts'

const URL_BASE = 'https://api.mercadopago.com'

/** A assinatura (`preapproval`) como o BFF a usa: só o que decide o plano e até quando ele vale. */
export interface AssinaturaNoMercadoPago {
  id: string
  /** `pending`, `authorized`, `paused` ou `cancelled`. Só `authorized` cobra e renova. */
  status: string
  /** `<tenant>:<funcionários>` gravado na criação: é como o BFF descobre de quem a assinatura é e quantos funcionários ela libera. */
  externalReference: string | null
  /** Quando o Mercado Pago cobra de novo: o dia anterior é o último dia pago. */
  proximoPagamento: Date | null
  iniciadaEm: Date
  /** Valor mensal cobrado hoje, em centavos; `null` se o Mercado Pago não informou. */
  valorCentavos: number | null
}

/** Fronteira fina com o Mercado Pago: o resto do BFF só conhece esta interface (os testes trocam por uma fake). */
export interface ApiDeAssinaturas {
  /** `null` quando o id não existe nesta conta. */
  buscarAssinatura(id: string): Promise<AssinaturaNoMercadoPago | null>
  /** A assinatura a que pertence uma cobrança recorrente (`authorized_payment`); `null` se a cobrança não existe. */
  buscarAssinaturaDaCobranca(cobrancaId: string): Promise<string | null>
  cancelarAssinatura(id: string): Promise<void>
  /** Cria a assinatura sem plano e sem cartão (`pending`); o admin a autoriza no `checkoutUrl`. */
  criarAssinatura(pedido: PedidoDeAssinatura): Promise<{ id: string; checkoutUrl: string }>
  /** Troca o valor das próximas cobranças (e a referência) de uma assinatura existente. Recusa vira `ErroHttp` 502. */
  atualizarAssinatura(id: string, mudanca: MudancaDeAssinatura): Promise<void>
}

export interface MudancaDeAssinatura {
  valorCentavos: number
  externalReference: string
}

export interface PedidoDeAssinatura extends MudancaDeAssinatura {
  titulo: string
  /** Para onde o Mercado Pago devolve o admin depois do checkout (`?preapproval_id=...`). */
  backUrl: string
  payerEmail: string
}

interface AssinaturaBruta {
  id: string
  status: string
  external_reference?: string | null
  init_point?: string
  next_payment_date?: string | null
  auto_recurring?: { transaction_amount?: number }
  date_created: string
}

const paraAssinatura = (bruta: AssinaturaBruta): AssinaturaNoMercadoPago => ({
  id: bruta.id,
  status: bruta.status,
  externalReference: bruta.external_reference ?? null,
  proximoPagamento: bruta.next_payment_date ? new Date(bruta.next_payment_date) : null,
  iniciadaEm: new Date(bruta.date_created),
  valorCentavos: typeof bruta.auto_recurring?.transaction_amount === 'number' ? Math.round(bruta.auto_recurring.transaction_amount * 100) : null,
})

/** Cobrança mensal em reais; o Mercado Pago recebe o valor em reais, não em centavos. */
const valorMensal = (centavos: number) => ({ frequency: 1, frequency_type: 'months', transaction_amount: centavos / 100, currency_id: 'BRL' })

/** Cliente HTTP do Mercado Pago. O token nunca aparece em mensagem de erro. */
export class ClienteMercadoPago implements ApiDeAssinaturas {
  private readonly token: string
  private readonly buscar: typeof fetch

  constructor(token: string, buscar: typeof fetch = fetch) {
    this.token = token
    this.buscar = buscar
  }

  async buscarAssinatura(id: string): Promise<AssinaturaNoMercadoPago | null> {
    const bruta = await this.chamar<AssinaturaBruta>('GET', `/preapproval/${encodeURIComponent(id)}`)
    return bruta ? paraAssinatura(bruta) : null
  }

  async buscarAssinaturaDaCobranca(cobrancaId: string): Promise<string | null> {
    const cobranca = await this.chamar<{ preapproval_id?: string }>('GET', `/authorized_payments/${encodeURIComponent(cobrancaId)}`)
    return cobranca?.preapproval_id ?? null
  }

  async cancelarAssinatura(id: string): Promise<void> {
    await this.chamar('PUT', `/preapproval/${encodeURIComponent(id)}`, { status: 'cancelled' })
  }

  async criarAssinatura(pedido: PedidoDeAssinatura): Promise<{ id: string; checkoutUrl: string }> {
    const corpo = { reason: pedido.titulo, external_reference: pedido.externalReference, payer_email: pedido.payerEmail, back_url: pedido.backUrl, status: 'pending', auto_recurring: valorMensal(pedido.valorCentavos) }
    const criada = await this.chamar<AssinaturaBruta>('POST', '/preapproval', corpo)
    if (!criada?.init_point) throw new ErroHttp(502, 'MERCADO_PAGO_RECUSOU', 'Mercado Pago não devolveu o link do checkout (init_point). Esperado: assinatura pending com init_point.')
    return { id: criada.id, checkoutUrl: criada.init_point }
  }

  async atualizarAssinatura(id: string, mudanca: MudancaDeAssinatura): Promise<void> {
    const atualizada = await this.chamar('PUT', `/preapproval/${encodeURIComponent(id)}`, { external_reference: mudanca.externalReference, auto_recurring: valorMensal(mudanca.valorCentavos) })
    if (!atualizada) throw new ErroHttp(502, 'MERCADO_PAGO_RECUSOU', `Assinatura ${id} não existe no Mercado Pago. Esperado: assinatura existente.`)
  }

  /** 404 vira `null`; qualquer outra recusa vira 502 (o Mercado Pago repete a notificação quando o webhook responde erro). */
  private async chamar<Resposta>(metodo: string, caminho: string, corpo?: unknown): Promise<Resposta | null> {
    const resposta = await this.buscar(`${URL_BASE}${caminho}`, {
      method: metodo,
      headers: { authorization: `Bearer ${this.token}`, 'content-type': 'application/json' },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
    if (resposta.status === 404) return null
    const texto = await resposta.text()
    if (!resposta.ok) throw new ErroHttp(502, 'MERCADO_PAGO_RECUSOU', `Mercado Pago recusou ${metodo} ${caminho} (HTTP ${resposta.status}): ${texto.slice(0, 200)}. Esperado: HTTP 2xx.`)
    return JSON.parse(texto) as Resposta
  }
}
