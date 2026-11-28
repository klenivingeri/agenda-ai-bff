import { describe, expect, it } from 'vitest'
import { ehCaminhoDoPainel } from './caminhoDoPainel.ts'

describe('ehCaminhoDoPainel', () => {
  it('vale para o painel e o que está abaixo dele', () => {
    for (const caminho of ['/painel', '/painel/', '/painel/entrar', '/painel/equipe/abc']) expect(ehCaminhoDoPainel(caminho)).toBe(true)
  })

  it('não vale para o site do cliente nem para nomes parecidos', () => {
    for (const caminho of ['/', '/horario', '/meus-agendamentos', '/paineis', '/painelx', '']) expect(ehCaminhoDoPainel(caminho)).toBe(false)
  })
})
