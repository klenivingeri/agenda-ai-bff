import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { CHAVE_FORMA_DA_AGENDA, lerForma, salvarForma } from './formaDaAgenda.ts'

describe('forma da agenda', () => {
  it('sem escolha salva, usa a grade', () => {
    expect(lerForma(new FakeStorageService())).toBe('grade')
  })

  it('lembra a forma escolhida', () => {
    const storage = new FakeStorageService()
    salvarForma('lista', storage)
    expect(lerForma(storage)).toBe('lista')
    salvarForma('grade', storage)
    expect(lerForma(storage)).toBe('grade')
  })

  it('ignora valor salvo desconhecido', () => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_FORMA_DA_AGENDA, 'mosaico')
    expect(lerForma(storage)).toBe('grade')
  })
})
