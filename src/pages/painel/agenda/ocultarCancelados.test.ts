import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { CHAVE_OCULTAR_CANCELADOS, lerOcultarCancelados, salvarOcultarCancelados } from './ocultarCancelados.ts'

describe('ocultar cancelados da agenda', () => {
  it('sem escolha salva, os cancelados aparecem', () => {
    expect(lerOcultarCancelados(new FakeStorageService())).toBe(false)
  })

  it('lembra a escolha de esconder e a de voltar a mostrar', () => {
    const storage = new FakeStorageService()
    salvarOcultarCancelados(true, storage)
    expect(lerOcultarCancelados(storage)).toBe(true)
    salvarOcultarCancelados(false, storage)
    expect(lerOcultarCancelados(storage)).toBe(false)
    expect(storage.ler(CHAVE_OCULTAR_CANCELADOS)).toBeNull()
  })

  it('ignora valor salvo desconhecido', () => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_OCULTAR_CANCELADOS, 'talvez')
    expect(lerOcultarCancelados(storage)).toBe(false)
  })
})
