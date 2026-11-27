import { describe, expect, it } from 'vitest'
import type { AvisoDto } from '../../shared/contracts.ts'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { avisoEmVigor, jaViuAviso, marcarAvisoVisto } from './aviso.ts'

const aviso = (extra: Partial<AvisoDto> = {}): AvisoDto => ({ ativo: true, mensagem: 'Fechado na sexta', tipo: 'INFO', inicio: null, fim: null, ...extra })
const agora = new Date('2026-11-21T12:00:00Z')

describe('avisoEmVigor', () => {
  it('ligado e sem período vale sempre', () => {
    expect(avisoEmVigor(aviso(), agora)).toBe(true)
  })

  it('desligado, ou ligado sem mensagem, não vale', () => {
    expect(avisoEmVigor(aviso({ ativo: false }), agora)).toBe(false)
    expect(avisoEmVigor(aviso({ mensagem: '   ' }), agora)).toBe(false)
  })

  it('respeita o início e o fim (o fim já não vale)', () => {
    expect(avisoEmVigor(aviso({ inicio: '2026-11-21T13:00:00Z' }), agora)).toBe(false)
    expect(avisoEmVigor(aviso({ inicio: '2026-11-21T12:00:00Z' }), agora)).toBe(true)
    expect(avisoEmVigor(aviso({ fim: '2026-11-21T12:00:00Z' }), agora)).toBe(false)
    expect(avisoEmVigor(aviso({ inicio: '2026-11-20T00:00:00Z', fim: '2026-11-22T00:00:00Z' }), agora)).toBe(true)
  })
})

describe('aviso visto na sessão', () => {
  it('lembra a mensagem vista e volta a mostrar uma mensagem nova', () => {
    const sessao = new FakeStorageService()
    expect(jaViuAviso(sessao, 'A')).toBe(false)
    marcarAvisoVisto(sessao, 'A')
    expect(jaViuAviso(sessao, 'A')).toBe(true)
    expect(jaViuAviso(sessao, 'B')).toBe(false)
  })
})
