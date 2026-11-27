import { describe, expect, it } from 'vitest'
import { linkDoMapa, urlDoMapaIncorporado } from './mapa.ts'

describe('mapa', () => {
  it('codifica o endereço na URL do mapa embutido', () => {
    expect(urlDoMapaIncorporado('Rua A, 1 & B')).toBe('https://maps.google.com/maps?q=Rua%20A%2C%201%20%26%20B&output=embed')
  })

  it('codifica o endereço no link para abrir o Google Maps', () => {
    expect(linkDoMapa('Rua A, 1')).toBe('https://www.google.com/maps/search/?api=1&query=Rua%20A%2C%201')
  })
})
