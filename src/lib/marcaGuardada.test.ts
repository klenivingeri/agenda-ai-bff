import { describe, expect, it } from 'vitest'
import type { StorageService } from '@/services/storageService.ts'
import { escopoDaRota, guardarCor, lerCorGuardada } from './marcaGuardada.ts'

class FakeStorage implements StorageService {
  private readonly itens = new Map<string, string>()
  ler(chave: string): string | null {
    return this.itens.get(chave) ?? null
  }
  gravar(chave: string, valor: string): void {
    this.itens.set(chave, valor)
  }
  remover(chave: string): void {
    this.itens.delete(chave)
  }
}

describe('escopoDaRota', () => {
  it('trata /painel e suas rotas como painel', () => {
    expect(escopoDaRota('/painel')).toBe('painel')
    expect(escopoDaRota('/painel/agenda')).toBe('painel')
  })

  it('trata o resto como site, inclusive caminhos que só começam parecido', () => {
    expect(escopoDaRota('/')).toBe('site')
    expect(escopoDaRota('/painelzinho')).toBe('site')
    expect(escopoDaRota('/meus-agendamentos')).toBe('site')
  })
})

describe('cor guardada', () => {
  it('não mistura a cor do site com a do painel', () => {
    const storage = new FakeStorage()
    guardarCor(storage, 'site', '#16A34A')
    expect(lerCorGuardada(storage, 'site')).toBe('#16A34A')
    expect(lerCorGuardada(storage, 'painel')).toBeUndefined()
  })
})
