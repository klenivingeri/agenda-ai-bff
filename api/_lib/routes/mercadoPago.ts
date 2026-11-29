import type { ExecutorDeRota } from '../http/roteador.ts'
import { receberNotificacao } from '../services/assinaturaMercadoPago.ts'
import { exigirMercadoPago } from './assinaturaAdmin.ts'

interface Notificacao {
  tipo: string | null
  id: string | null
}

/** O Mercado Pago avisa por JSON (`{ type, data: { id } }`) ou, no formato antigo, por query (`?topic=...&id=...`); lê os dois. */
async function lerNotificacao(requisicao: Request): Promise<Notificacao> {
  const { searchParams } = new URL(requisicao.url)
  const corpo = (await requisicao.json().catch(() => null)) as { type?: unknown; data?: { id?: unknown } } | null
  const tipo = corpo?.type ?? searchParams.get('type') ?? searchParams.get('topic')
  const id = corpo?.data?.id ?? searchParams.get('data.id') ?? searchParams.get('id')
  return { tipo: typeof tipo === 'string' ? tipo : null, id: typeof id === 'string' || typeof id === 'number' ? String(id) : null }
}

/**
 * POST /mercadopago/webhook: público (o Mercado Pago não tem sessão). Responde 200 até para o aviso que ignora, para ele não repetir;
 * falha ao consultar o Mercado Pago responde erro de propósito, para ele tentar de novo.
 */
export const receberAvisoDoMercadoPago: ExecutorDeRota = async (contexto) => {
  const { tipo, id } = await lerNotificacao(contexto.requisicao)
  await receberNotificacao(await contexto.obterRepositorios(), exigirMercadoPago(contexto), tipo, id)
  return new Response(null, { status: 200 })
}
