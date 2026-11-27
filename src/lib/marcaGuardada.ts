import type { StorageService } from '@/services/storageService.ts'

/** O site do cliente usa a cor da barbearia; o painel, a cor de quem está logado. Cada um guarda a sua. */
export type EscopoDaMarca = 'site' | 'painel'

const CHAVES: Record<EscopoDaMarca, string> = { site: 'app:cor-site', painel: 'app:cor-painel' }

/** `/painel` e o que vem depois dele é o painel; o resto é o site do cliente. */
export function escopoDaRota(caminho: string): EscopoDaMarca {
  return caminho === '/painel' || caminho.startsWith('/painel/') ? 'painel' : 'site'
}

/** Última cor aplicada neste escopo. Serve para a primeira pintura já sair na cor certa, antes de o servidor responder (sem piscar a padrão). */
export function lerCorGuardada(storage: StorageService, escopo: EscopoDaMarca): string | undefined {
  return storage.ler(CHAVES[escopo]) ?? undefined
}

export function guardarCor(storage: StorageService, escopo: EscopoDaMarca, cor: string): void {
  storage.gravar(CHAVES[escopo], cor)
}
