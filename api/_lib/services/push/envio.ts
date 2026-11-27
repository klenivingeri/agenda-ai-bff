import { sendNotification } from 'web-push'
import type { Ambiente } from '../../ambiente.ts'
import type { BarbeariaDoc, InscricaoPushDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { decifrar } from '../cifra.ts'

/** O que o service worker recebe (`public/sw.js`): título, texto e a tela que a notificação abre. */
export interface AvisoDePush {
  titulo: string
  corpo: string
  url: string
}

export interface ChavesDeEnvio {
  publica: string
  privada: string
  /** Contato exigido pelo padrão VAPID (`mailto:...`). */
  assunto: string
}

/** Entrega um aviso a um aparelho. Injetado para os testes não chamarem o serviço de push de verdade. */
export type TransportePush = (inscricao: InscricaoPushDoc, aviso: AvisoDePush, chaves: ChavesDeEnvio) => Promise<void>

export interface DependenciasDePush {
  repositorios: Repositorios
  ambiente: Ambiente
  /** Ausente: nenhum push é enviado (testes e ambientes sem push). */
  transporte: TransportePush | undefined
}

const UM_DIA_EM_SEGUNDOS = 86_400
const STATUS_DE_APARELHO_QUE_SUMIU = [404, 410]

/** Transporte real, com o pacote `web-push`. O aviso viaja cifrado de ponta a ponta até o aparelho. */
export const transportarPorWebPush: TransportePush = async (inscricao, aviso, chaves) => {
  const destino = { endpoint: inscricao.endpoint, keys: { p256dh: inscricao.chaveP256dh, auth: inscricao.chaveAuth } }
  const vapidDetails = { subject: chaves.assunto, publicKey: chaves.publica, privateKey: chaves.privada }
  await sendNotification(destino, JSON.stringify(aviso), { vapidDetails, TTL: UM_DIA_EM_SEGUNDOS })
}

/** O par da própria barbearia (privada cifrada no banco); na falta dele, o do ambiente. Sem par completo ou sem contato, não há envio. */
export function resolverChavesDeEnvio(barbearia: BarbeariaDoc | null, ambiente: Ambiente): ChavesDeEnvio | null {
  const assunto = ambiente.vapidSubject
  if (!assunto) return null
  if (barbearia?.vapidPublicKey && barbearia.vapidPrivadaCifrada) {
    return { publica: barbearia.vapidPublicKey, privada: decifrar(barbearia.vapidPrivadaCifrada, ambiente.dataEncryptionKey), assunto }
  }
  if (!ambiente.vapidPublicKey || !ambiente.vapidPrivateKey) return null
  return { publica: ambiente.vapidPublicKey, privada: ambiente.vapidPrivateKey, assunto }
}

/** `410 Gone` (ou 404): o usuário desinstalou o app ou revogou a permissão, a inscrição nunca mais volta a valer. */
function aparelhoSumiu(erro: unknown): boolean {
  return typeof erro === 'object' && erro !== null && 'statusCode' in erro && STATUS_DE_APARELHO_QUE_SUMIU.includes(Number(erro.statusCode))
}

async function enviarAoAparelho(inscricao: InscricaoPushDoc, aviso: AvisoDePush, chaves: ChavesDeEnvio, { repositorios, transporte }: DependenciasDePush): Promise<void> {
  try {
    await transporte?.(inscricao, aviso, chaves)
  } catch (erro) {
    if (aparelhoSumiu(erro)) await repositorios.inscricoesPush.remover(inscricao.tenant, inscricao.endpoint)
    else console.error(`[push] falha ao avisar o aparelho ${inscricao.endpoint.slice(0, 40)}...`, erro)
  }
}

/**
 * Manda o aviso a cada aparelho. Nunca rejeita: o push é um extra, e a falha dele não pode derrubar o agendamento
 * que o disparou. Aparelhos que o serviço de push recusou com 410 são removidos.
 */
export async function enviarAviso(tenant: string, inscricoes: readonly InscricaoPushDoc[], aviso: AvisoDePush, dependencias: DependenciasDePush): Promise<void> {
  if (!dependencias.transporte || inscricoes.length === 0) return
  try {
    const chaves = resolverChavesDeEnvio(await dependencias.repositorios.barbearias.buscarAtiva(tenant), dependencias.ambiente)
    if (chaves) await Promise.all(inscricoes.map((inscricao) => enviarAoAparelho(inscricao, aviso, chaves, dependencias)))
  } catch (erro) {
    console.error('[push] falha ao preparar o envio', erro)
  }
}
