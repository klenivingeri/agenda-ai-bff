import type { StorageService } from '@/services/storageService.ts'
import type { FormaDaAgenda } from './periodoDaAgenda.ts'

export const CHAVE_FORMA_DA_AGENDA = 'painel:agenda:forma'

/** Forma escolhida da última vez neste aparelho; sem escolha (ou valor desconhecido), a grade de horas. */
export function lerForma(storage: StorageService): FormaDaAgenda {
  return storage.ler(CHAVE_FORMA_DA_AGENDA) === 'lista' ? 'lista' : 'grade'
}

export function salvarForma(forma: FormaDaAgenda, storage: StorageService): void {
  storage.gravar(CHAVE_FORMA_DA_AGENDA, forma)
}
