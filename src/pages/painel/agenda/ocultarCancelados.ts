import { useState } from 'react'
import { storage, type StorageService } from '@/services/storageService.ts'

export const CHAVE_OCULTAR_CANCELADOS = 'painel:agenda:ocultar-cancelados'

/** Escolha da última vez neste aparelho; sem escolha, os cancelados aparecem (como sempre foi). */
export function lerOcultarCancelados(armazenamento: StorageService): boolean {
  return armazenamento.ler(CHAVE_OCULTAR_CANCELADOS) === '1'
}

export function salvarOcultarCancelados(ocultar: boolean, armazenamento: StorageService): void {
  if (ocultar) armazenamento.gravar(CHAVE_OCULTAR_CANCELADOS, '1')
  else armazenamento.remover(CHAVE_OCULTAR_CANCELADOS)
}

/** Se a Agenda esconde os cancelados, lembrado neste aparelho. */
export function useOcultarCancelados(): { ocultarCancelados: boolean; alternarCancelados: () => void } {
  const [ocultarCancelados, definirOcultarCancelados] = useState(() => lerOcultarCancelados(storage))
  const alternarCancelados = (): void => {
    salvarOcultarCancelados(!ocultarCancelados, storage)
    definirOcultarCancelados(!ocultarCancelados)
  }
  return { ocultarCancelados, alternarCancelados }
}
