import type { StorageService } from '@/services/storageService.ts'

export const CHAVE_CONVITE_DISPENSADO = 'app:convite-instalar-dispensado'

/** `nenhum`: nada a oferecer. `nativo`: o navegador entrega o diálogo de instalação. `ios`: só dá para ensinar o caminho pelo menu Compartilhar. */
export type ConviteDeInstalacao = 'nenhum' | 'nativo' | 'ios'

export interface EntradaDoConvite {
  jaInstalado: boolean
  dialogoNativoDisponivel: boolean
  dispensado: boolean
}

const EH_IOS = /iPhone|iPad|iPod/

/** iPadOS 13+ se apresenta como Mac; o toque é o que o denuncia. */
export function ehIos(userAgent: string, pontosDeToque = 0): boolean {
  return EH_IOS.test(userAgent) || (userAgent.includes('Macintosh') && pontosDeToque > 1)
}

/**
 * Decide o convite: nunca para quem já instalou ou dispensou. No iOS não existe diálogo nativo, então só se ensina o
 * caminho manual; nos demais, o convite só aparece quando o navegador sinalizou que a instalação é possível.
 */
export function decidirConvite(entrada: EntradaDoConvite, ios: boolean): ConviteDeInstalacao {
  if (entrada.jaInstalado || entrada.dispensado) return 'nenhum'
  if (entrada.dialogoNativoDisponivel) return 'nativo'
  return ios ? 'ios' : 'nenhum'
}

export const conviteFoiDispensado = (storage: StorageService): boolean => storage.ler(CHAVE_CONVITE_DISPENSADO) === '1'

export function dispensarConvite(storage: StorageService): void {
  storage.gravar(CHAVE_CONVITE_DISPENSADO, '1')
}
