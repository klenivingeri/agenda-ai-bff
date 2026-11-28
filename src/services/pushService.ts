import { FORCAR_AVISOS } from '@/lib/avisosForcados.ts'
import { obterIdDoNavegador } from '@/lib/clienteDoNavegador.ts'
import { chaveDePushDispensado, chaveVapidParaBytes, decidirAvisoDePush, type AvisoDePush, type DestinoDoPush } from '@/lib/push.ts'
import { clienteApi } from './apiClient.ts'
import { storage } from './storageService.ts'

const navegadorSuportaPush = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Sem service worker registrado não há onde inscrever: em desenvolvimento ele não é registrado (só em produção). */
async function lerRegistro(): Promise<ServiceWorkerRegistration | null> {
  if (!navegadorSuportaPush()) return null
  return (await navigator.serviceWorker.getRegistration()) ?? null
}

/** Olha o navegador e decide se vale mostrar o aviso de notificações. Nunca rejeita: na dúvida, não mostra nada. */
export async function consultarAvisoDePush(chaveVapid: string, destino: DestinoDoPush): Promise<AvisoDePush> {
  const dispensado = storage.ler(chaveDePushDispensado(destino)) === '1'
  if (FORCAR_AVISOS) return dispensado ? 'nenhum' : 'ativar'
  try {
    const registro = await lerRegistro()
    const inscricao = registro ? await registro.pushManager.getSubscription() : null
    return decidirAvisoDePush({
      suportado: registro !== null,
      chaveConfigurada: chaveVapid !== '',
      permissao: registro ? Notification.permission : 'default',
      inscrito: inscricao !== null,
      dispensado,
    })
  } catch {
    return 'nenhum'
  }
}

/** O cliente se identifica pelo ID do navegador; a equipe, pela sessão do painel (cookie). */
function entregarInscricao(inscricao: PushSubscription, destino: DestinoDoPush): Promise<unknown> {
  if (destino === 'equipe') return clienteApi.chamar('/painel/push/inscricoes', { metodo: 'POST', corpo: inscricao.toJSON() })
  return clienteApi.chamar('/push/inscricoes', { metodo: 'POST', corpo: inscricao.toJSON(), clienteId: obterIdDoNavegador(storage) })
}

/**
 * Pede a permissão (só funciona a partir de um clique), inscreve este aparelho no serviço de push do navegador e
 * entrega a inscrição ao servidor. Devolve `false` se o usuário negou ou fechou o pedido.
 */
export async function ativarPush(chaveVapid: string, destino: DestinoDoPush): Promise<boolean> {
  const registro = await lerRegistro()
  if (!registro) return false
  if ((await Notification.requestPermission()) !== 'granted') return false
  const inscricao = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveVapidParaBytes(chaveVapid) })
  await entregarInscricao(inscricao, destino)
  return true
}

export function dispensarAvisoDePush(destino: DestinoDoPush): void {
  storage.gravar(chaveDePushDispensado(destino), '1')
}
