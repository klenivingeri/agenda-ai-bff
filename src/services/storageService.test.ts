import { describe, expect, it } from 'vitest'
import { FakeStorageService } from './fakeStorageService.ts'
import { BrowserStorageService, type ArmazenamentoBruto } from './storageService.ts'

class ArmazenamentoBloqueado implements ArmazenamentoBruto {
  getItem(): string | null {
    throw new Error('bloqueado')
  }
  setItem(): void {
    throw new Error('cheio')
  }
  removeItem(): void {
    throw new Error('bloqueado')
  }
}

describe('BrowserStorageService', () => {
  it('lê o que gravou e esquece o que removeu', () => {
    const memoria = new Map<string, string>()
    const bruto: ArmazenamentoBruto = {
      getItem: (chave) => memoria.get(chave) ?? null,
      setItem: (chave, valor) => void memoria.set(chave, valor),
      removeItem: (chave) => void memoria.delete(chave),
    }
    const servico = new BrowserStorageService(() => bruto)
    servico.gravar('a', '1')
    expect(servico.ler('a')).toBe('1')
    servico.remover('a')
    expect(servico.ler('a')).toBeNull()
  })

  it('não lança quando o armazenamento está bloqueado ou cheio', () => {
    const servico = new BrowserStorageService(() => new ArmazenamentoBloqueado())
    expect(servico.ler('a')).toBeNull()
    expect(() => servico.gravar('a', '1')).not.toThrow()
    expect(() => servico.remover('a')).not.toThrow()
  })
})

describe('FakeStorageService', () => {
  it('guarda em memória', () => {
    const fake = new FakeStorageService()
    fake.gravar('x', 'y')
    expect(fake.ler('x')).toBe('y')
  })
})
