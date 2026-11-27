import type { StorageService } from './storageService.ts'

/** Armazenamento em memória para testes: nada de `localStorage` real. */
export class FakeStorageService implements StorageService {
  private readonly valores = new Map<string, string>()

  ler(chave: string): string | null {
    return this.valores.get(chave) ?? null
  }

  gravar(chave: string, valor: string): void {
    this.valores.set(chave, valor)
  }

  remover(chave: string): void {
    this.valores.delete(chave)
  }
}
