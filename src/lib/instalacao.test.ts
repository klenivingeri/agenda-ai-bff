import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { conviteFoiDispensado, decidirConvite, dispensarConvite, ehIos, type EntradaDoConvite } from './instalacao.ts'

const base: EntradaDoConvite = { jaInstalado: false, dialogoNativoDisponivel: false, dispensado: false }

describe('decidirConvite', () => {
  it('oferece o diálogo nativo quando o navegador permite', () => {
    expect(decidirConvite({ ...base, dialogoNativoDisponivel: true }, false)).toBe('nativo')
  })

  it('no iOS sem diálogo nativo, ensina o caminho manual', () => {
    expect(decidirConvite(base, true)).toBe('ios')
  })

  it('não oferece nada em navegador sem suporte', () => {
    expect(decidirConvite(base, false)).toBe('nenhum')
  })

  it('não oferece a quem já instalou ou dispensou', () => {
    expect(decidirConvite({ ...base, dialogoNativoDisponivel: true, jaInstalado: true }, false)).toBe('nenhum')
    expect(decidirConvite({ ...base, dialogoNativoDisponivel: true, dispensado: true }, true)).toBe('nenhum')
  })
})

describe('ehIos', () => {
  it('reconhece iPhone e iPad antigos pelo user agent', () => {
    expect(ehIos('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true)
  })

  it('reconhece o iPad que se apresenta como Mac, só com toque', () => {
    expect(ehIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true)
    expect(ehIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false)
  })

  it('não confunde Android com iOS', () => {
    expect(ehIos('Mozilla/5.0 (Linux; Android 14)')).toBe(false)
  })
})

describe('dispensa do convite', () => {
  it('lembra a dispensa no armazenamento', () => {
    const storage = new FakeStorageService()
    expect(conviteFoiDispensado(storage)).toBe(false)
    dispensarConvite(storage)
    expect(conviteFoiDispensado(storage)).toBe(true)
  })
})
