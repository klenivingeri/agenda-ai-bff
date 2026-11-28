import { describe, expect, it } from 'vitest'
import { tituloDoSite } from './tituloDoSite.ts'

describe('tituloDoSite', () => {
  it('no site é o nome da barbearia; no painel ganha "Painel"', () => {
    expect(tituloDoSite('Barber House', '/')).toBe('Barber House')
    expect(tituloDoSite('Barber House', '/horario')).toBe('Barber House')
    expect(tituloDoSite('Barber House', '/painel')).toBe('Barber House Painel')
    expect(tituloDoSite('Barber House', '/painel/equipe')).toBe('Barber House Painel')
  })
})
