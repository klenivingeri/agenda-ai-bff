import { describe, expect, it } from 'vitest'
import { calcularVisibilidade } from './rolagem.ts'

describe('calcularVisibilidade', () => {
  it('fica visível no topo e quando a página não rola', () => {
    expect(calcularVisibilidade(0, 50, true, false)).toBe(true)
    expect(calcularVisibilidade(200, 100, false, false)).toBe(true)
  })

  it('some ao rolar para baixo e volta ao rolar para cima', () => {
    expect(calcularVisibilidade(200, 100, true, true)).toBe(false)
    expect(calcularVisibilidade(100, 200, true, false)).toBe(true)
  })

  it('mantém o estado se a posição não mudou', () => {
    expect(calcularVisibilidade(100, 100, true, false)).toBe(false)
    expect(calcularVisibilidade(100, 100, true, true)).toBe(true)
  })
})
