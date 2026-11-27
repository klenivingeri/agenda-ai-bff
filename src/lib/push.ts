/** `ativar`: dá para pedir a permissão agora. `bloqueado`: o cliente negou antes, só ele reverte nas configurações do navegador. */
export type AvisoDePush = 'nenhum' | 'ativar' | 'bloqueado'

export interface EntradaDoAvisoDePush {
  suportado: boolean
  chaveConfigurada: boolean
  permissao: NotificationPermission
  inscrito: boolean
  dispensado: boolean
}

/**
 * Decide o que mostrar: nada se o navegador não suporta (no iPhone só funciona com o app instalado), se a barbearia
 * ainda não tem chave VAPID, se o aparelho já está inscrito ou se o cliente dispensou.
 */
export function decidirAvisoDePush(entrada: EntradaDoAvisoDePush): AvisoDePush {
  if (!entrada.suportado || !entrada.chaveConfigurada || entrada.inscrito || entrada.dispensado) return 'nenhum'
  return entrada.permissao === 'denied' ? 'bloqueado' : 'ativar'
}

/** A chave VAPID viaja em base64url; o `subscribe` do navegador quer os bytes. */
export function chaveVapidParaBytes(chave: string): Uint8Array<ArrayBuffer> {
  const base64 = chave.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(chave.length / 4) * 4, '=')
  const texto = atob(base64)
  return Uint8Array.from(texto, (caractere) => caractere.charCodeAt(0))
}

/** Quem vai receber: o cliente (confirmação do horário dele) ou a equipe (agendamento novo). */
export type DestinoDoPush = 'cliente' | 'equipe'

/** Cada destino dispensa o convite por conta própria: dispensar no painel não cala o do cliente no mesmo aparelho. */
export const chaveDePushDispensado = (destino: DestinoDoPush): string => (destino === 'cliente' ? 'app:aviso-push-dispensado' : 'app:aviso-push-equipe-dispensado')
