import type { StorageService } from '@/services/storageService.ts'

/** Registra o service worker só em produção: em desenvolvimento ele atrapalharia o recarregamento. */
export function registrarServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((erro: unknown) => {
      console.error('Não foi possível registrar o service worker:', erro)
    })
  })
}

export const CHAVE_ULTIMA_RECARGA_POR_VERSAO = 'app:recarga-por-versao'
const INTERVALO_MINIMO_ENTRE_RECARGAS_MS = 60_000

/** Recarrega no máximo uma vez por minuto: se o arquivo continua faltando depois da recarga, não entra em laço. */
export function deveRecarregar(ultimaRecargaEm: number, agora: number): boolean {
  return agora - ultimaRecargaEm >= INTERVALO_MINIMO_ENTRE_RECARGAS_MS
}

/**
 * O HTML guardado pode apontar para um trecho do app (`/assets/*.js`) que uma versão nova apagou. O Vite avisa com
 * `vite:preloadError`; recarregar traz o HTML novo e os trechos certos.
 */
export function recarregarSeUmTrechoSumir(storage: StorageService): void {
  window.addEventListener('vite:preloadError', () => {
    const agora = Date.now()
    if (!deveRecarregar(Number(storage.ler(CHAVE_ULTIMA_RECARGA_POR_VERSAO) ?? 0), agora)) return
    storage.gravar(CHAVE_ULTIMA_RECARGA_POR_VERSAO, String(agora))
    window.location.reload()
  })
}
