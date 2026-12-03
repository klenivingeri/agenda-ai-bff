import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { AJUSTES_PADRAO, CHAVE_AJUSTES_DA_GRADE, lerAjustes, salvarAjustes } from './ajustesDaGrade.ts'

describe('ajustes da grade', () => {
  it('sem escolha salva, tudo ligado', () => {
    expect(lerAjustes(new FakeStorageService())).toEqual(AJUSTES_PADRAO)
  })

  it('lembra o que foi desligado', () => {
    const storage = new FakeStorageService()
    salvarAjustes({ linhaDoTempo: false, regua: true, bloqueador: false }, storage)
    expect(lerAjustes(storage)).toEqual({ linhaDoTempo: false, regua: true, bloqueador: false })
  })

  it('ignora valor salvo inválido', () => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_AJUSTES_DA_GRADE, '{"regua":"não"')
    expect(lerAjustes(storage)).toEqual(AJUSTES_PADRAO)
    storage.gravar(CHAVE_AJUSTES_DA_GRADE, '{"regua":"não","bloqueador":false}')
    expect(lerAjustes(storage)).toEqual({ ...AJUSTES_PADRAO, bloqueador: false })
  })
})
