import { FORCAR_AVISOS } from '@/lib/avisosForcados.ts'
import { obterIdDoNavegador } from '@/lib/clienteDoNavegador.ts'
import { CHAVE_PUSH_DISPENSADO, chaveVapidParaBytes, decidirAvisoDePush, type AvisoDePush } from '@/lib/push.ts'
import { clienteApi } from './apiClient.ts'
import { storage } from './storageService.ts'

const navegadorSuportaPush = (): boolean => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** Sem service worker registrado não há onde inscrever: em desenvolvimento ele não é registrado (só em produção). */
async function lerRegistro(): Promise<ServiceWorkerRegistration | null> {
  if (!navegadorSuportaPush()) return null
  return (await navigator.serviceWorker.getRegistration()) ?? null
}

/** Olha o navegador e decide se vale mostrar o aviso de notificações. Nunca rejeita: na dúvida, não mostra nada. */
export async function consultarAvisoDePush(chaveVapid: string): Promise<AvisoDePush> {
  if (FORCAR_AVISOS) return 'ativar'
  try {
    const registro = await lerRegistro()
    const inscricao = registro ? await registro.pushManager.getSubscription() : null
    return decidirAvisoDePush({
      suportado: registro !== null,
      chaveConfigurada: chaveVapid !== '',
      permissao: registro ? Notification.permission : 'default',
      inscrito: inscricao !== null,
      dispensado: storage.ler(CHAVE_PUSH_DISPENSADO) === '1',
    })
  } catch {
    return 'nenhum'
  }
}

/**
 * Pede a permissão (só funciona a partir de um clique), inscreve este aparelho no serviço de push do navegador e
 * entrega a inscrição ao servidor. Devolve `false` se o cliente negou ou fechou o pedido.
 */
export async function ativarPush(chaveVapid: string): Promise<boolean> {
  const registro = await lerRegistro()
  if (!registro) return false
  if ((await Notification.requestPermission()) !== 'granted') return false
  const inscricao = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveVapidParaBytes(chaveVapid) })
  await clienteApi.chamar('/push/inscricoes', { metodo: 'POST', corpo: inscricao.toJSON(), clienteId: obterIdDoNavegador(storage) })
  return true
}

export function dispensarAvisoDePush(): void {
  storage.gravar(CHAVE_PUSH_DISPENSADO, '1')
}
