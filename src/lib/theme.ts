import type { StorageService } from '@/services/storageService.ts'

export type Tema = 'claro' | 'escuro'

export const CHAVE_TEMA = 'app:tema'

/** O pedaço do elemento raiz de que o tema precisa (facilita o teste sem navegador). */
export interface RaizDoTema {
  classList: { toggle(classe: string, forcar?: boolean): boolean }
}

/** Escolha salva; sem escolha, segue a preferência do sistema do aparelho. */
export function lerTema(storage: StorageService, sistemaPrefereEscuro = false): Tema {
  const salvo = storage.ler(CHAVE_TEMA)
  if (salvo === 'escuro' || salvo === 'claro') return salvo
  return sistemaPrefereEscuro ? 'escuro' : 'claro'
}

/** Pinta a barra de status do app instalado com o fundo do site (`--background`), que muda com o tema. */
function sincronizarCorDaBarra(): void {
  if (typeof document === 'undefined') return
  const cor = getComputedStyle(document.documentElement).getPropertyValue('--background').trim()
  if (cor) document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', cor))
}

export function aplicarTema(tema: Tema, raiz: RaizDoTema = document.documentElement): void {
  raiz.classList.toggle('dark', tema === 'escuro')
  sincronizarCorDaBarra()
}

export function salvarTema(tema: Tema, storage: StorageService, raiz?: RaizDoTema): void {
  aplicarTema(tema, raiz)
  storage.gravar(CHAVE_TEMA, tema)
}

export function sistemaPrefereEscuro(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
}
