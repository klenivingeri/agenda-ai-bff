import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { CHAVE_TEMA, aplicarTema, lerTema, salvarTema, type RaizDoTema } from './theme.ts'

class FakeRaiz implements RaizDoTema {
  escuro = false
  classList = {
    toggle: (classe: string, forcar?: boolean): boolean => {
      if (classe === 'dark') this.escuro = forcar ?? !this.escuro
      return this.escuro
    },
  }
}

describe('lerTema', () => {
  it('prefere a escolha salva', () => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_TEMA, 'escuro')
    expect(lerTema(storage, false)).toBe('escuro')
  })

  it('sem escolha, segue o sistema', () => {
    const storage = new FakeStorageService()
    expect(lerTema(storage, true)).toBe('escuro')
    expect(lerTema(storage, false)).toBe('claro')
  })

  it('ignora valor salvo desconhecido', () => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_TEMA, 'roxo')
    expect(lerTema(storage)).toBe('claro')
  })
})

describe('aplicarTema e salvarTema', () => {
  it('liga e desliga a classe dark', () => {
    const raiz = new FakeRaiz()
    aplicarTema('escuro', raiz)
    expect(raiz.escuro).toBe(true)
    aplicarTema('claro', raiz)
    expect(raiz.escuro).toBe(false)
  })

  it('salvarTema aplica e grava', () => {
    const raiz = new FakeRaiz()
    const storage = new FakeStorageService()
    salvarTema('escuro', storage, raiz)
    expect(raiz.escuro).toBe(true)
    expect(storage.ler(CHAVE_TEMA)).toBe('escuro')
  })
})
