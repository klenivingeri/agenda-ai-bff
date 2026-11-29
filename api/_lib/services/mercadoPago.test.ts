import { describe, expect, it } from 'vitest'
import { ErroHttp } from '../http/ErroHttp.ts'
import { ClienteMercadoPago } from './mercadoPago.ts'

const TOKEN = 'APP_USR-segredo-que-nao-pode-vazar'

interface Chamada {
  url: string
  metodo: string | undefined
  autorizacao: string | null
  corpo: unknown
}

/** `fetch` falso: responde com o que for dado e guarda a chamada para conferir. */
function clienteComResposta(status: number, corpo: unknown): { cliente: ClienteMercadoPago; chamadas: Chamada[] } {
  const chamadas: Chamada[] = []
  const buscar: typeof fetch = async (entrada, opcoes) => {
    chamadas.push({ url: String(entrada), metodo: opcoes?.method, autorizacao: new Headers(opcoes?.headers).get('authorization'), corpo: opcoes?.body ? JSON.parse(String(opcoes.body)) : undefined })
    return new Response(JSON.stringify(corpo), { status })
  }
  return { cliente: new ClienteMercadoPago(TOKEN, buscar), chamadas }
}

describe('ClienteMercadoPago', () => {
  it('lê a assinatura: referência, próxima cobrança e início', async () => {
    const { cliente, chamadas } = clienteComResposta(200, { id: 'abc', status: 'authorized', external_reference: 'casa:1', next_payment_date: '2026-12-29T10:00:00.000-03:00', auto_recurring: { transaction_amount: 37.9 }, date_created: '2026-11-29T10:00:00.000-03:00' })
    expect(await cliente.buscarAssinatura('abc')).toEqual({ id: 'abc', status: 'authorized', externalReference: 'casa:1', proximoPagamento: new Date('2026-12-29T13:00:00Z'), iniciadaEm: new Date('2026-11-29T13:00:00Z'), valorCentavos: 3790 })
    expect(chamadas[0]).toMatchObject({ url: 'https://api.mercadopago.com/preapproval/abc', metodo: 'GET', autorizacao: `Bearer ${TOKEN}` })
  })

  it('assinatura sem referência e sem próxima cobrança vem com nulos', async () => {
    const { cliente } = clienteComResposta(200, { id: 'abc', status: 'pending', date_created: '2026-11-29T13:00:00.000Z' })
    expect(await cliente.buscarAssinatura('abc')).toMatchObject({ externalReference: null, proximoPagamento: null, valorCentavos: null })
  })

  it('404 vira null, para o BFF dizer "não existe" em vez de erro do servidor', async () => {
    expect(await clienteComResposta(404, { message: 'not found' }).cliente.buscarAssinatura('x')).toBeNull()
    expect(await clienteComResposta(404, {}).cliente.buscarAssinaturaDaCobranca('x')).toBeNull()
  })

  it('acha a assinatura de uma cobrança recorrente e cancela pelo status', async () => {
    const achada = clienteComResposta(200, { preapproval_id: 'pre-9' })
    expect(await achada.cliente.buscarAssinaturaDaCobranca('cob-1')).toBe('pre-9')
    expect(achada.chamadas[0]!.url).toBe('https://api.mercadopago.com/authorized_payments/cob-1')
    const cancelada = clienteComResposta(200, {})
    await cancelada.cliente.cancelarAssinatura('pre-9')
    expect(cancelada.chamadas[0]).toMatchObject({ url: 'https://api.mercadopago.com/preapproval/pre-9', metodo: 'PUT', corpo: { status: 'cancelled' } })
  })

  it('cria a assinatura pending com referência, e-mail, retorno e valor mensal em reais, e devolve o link do checkout', async () => {
    const { cliente, chamadas } = clienteComResposta(201, { id: 'nova', init_point: 'https://mp.exemplo/checkout?nova' })
    const criada = await cliente.criarAssinatura({ titulo: 'Eniv - Equipe', valorCentavos: 3790, externalReference: 'casa:1', backUrl: 'https://casa.com.br/painel/assinatura/retorno', payerEmail: 'dono@casa.com' })
    expect(criada).toEqual({ id: 'nova', checkoutUrl: 'https://mp.exemplo/checkout?nova' })
    expect(chamadas[0]).toMatchObject({ url: 'https://api.mercadopago.com/preapproval', metodo: 'POST' })
    expect(chamadas[0]!.corpo).toEqual({
      reason: 'Eniv - Equipe',
      external_reference: 'casa:1',
      payer_email: 'dono@casa.com',
      back_url: 'https://casa.com.br/painel/assinatura/retorno',
      status: 'pending',
      auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: 37.9, currency_id: 'BRL' },
    })
  })

  it('criação sem init_point vira 502', async () => {
    const { cliente } = clienteComResposta(201, { id: 'nova' })
    const pedido = { titulo: 'x', valorCentavos: 100, externalReference: 'casa:0', backUrl: 'https://casa.com.br/r', payerEmail: 'a@b.c' }
    await expect(cliente.criarAssinatura(pedido)).rejects.toMatchObject({ status: 502 })
  })

  it('atualiza valor e referência da mesma assinatura; assinatura inexistente (404) vira 502', async () => {
    const { cliente, chamadas } = clienteComResposta(200, { id: 'pre-1' })
    await cliente.atualizarAssinatura('pre-1', { valorCentavos: 5790, externalReference: 'casa:2' })
    expect(chamadas[0]).toMatchObject({ url: 'https://api.mercadopago.com/preapproval/pre-1', metodo: 'PUT', corpo: { external_reference: 'casa:2', auto_recurring: { transaction_amount: 57.9, currency_id: 'BRL' } } })
    await expect(clienteComResposta(404, {}).cliente.atualizarAssinatura('x', { valorCentavos: 1, externalReference: 'casa:0' })).rejects.toMatchObject({ status: 502 })
  })

  it('recusa do Mercado Pago vira 502 e o token nunca aparece na mensagem; o id é escapado no caminho', async () => {
    const { cliente, chamadas } = clienteComResposta(401, { message: 'invalid token' })
    const erro = await cliente.buscarAssinatura('a/b?c').catch((falha: unknown) => falha)
    expect(erro).toBeInstanceOf(ErroHttp)
    expect(erro).toMatchObject({ status: 502, codigo: 'MERCADO_PAGO_RECUSOU' })
    expect((erro as Error).message).not.toContain(TOKEN)
    expect(chamadas[0]!.url).toBe('https://api.mercadopago.com/preapproval/a%2Fb%3Fc')
  })
})
