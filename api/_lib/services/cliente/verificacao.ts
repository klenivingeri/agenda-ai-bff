import type { ClienteDoc } from '../../models/documentos.ts'

type CadastroDoCliente = Pick<ClienteDoc, 'clienteId' | 'contatoConfirmadoEm'>

/** Conta Google: o e-mail é o `clienteId`, e um e-mail nunca colide com o UUID do navegador (ver `identidade.ts`). */
export const ehContaGoogle = (clienteId: string): boolean => clienteId.includes('@')

/**
 * Cliente verificado (o selo): só quem tem e-mail no banco, isto é, conta Google (docs/explore.md, 2.6).
 * A confirmação manual da barbearia pelo WhatsApp **não** dá o selo.
 */
export function clienteVerificado(cliente: CadastroDoCliente | null | undefined): boolean {
  return cliente ? ehContaGoogle(cliente.clienteId) : false
}

/**
 * O contato não precisa mais de confirmação: o cliente é verificado **ou** a barbearia já o confirmou pelo WhatsApp.
 * Decide o status inicial do agendamento, as ações do painel e as pendências; o selo é `clienteVerificado`.
 */
export function contatoDispensaConfirmacao(cliente: CadastroDoCliente | null | undefined): boolean {
  if (!cliente) return false
  return clienteVerificado(cliente) || cliente.contatoConfirmadoEm !== null
}
