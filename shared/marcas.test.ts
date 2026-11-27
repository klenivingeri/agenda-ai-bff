import { describe, expect, it } from 'vitest'
import { corDeContraste, luminancia } from '../src/lib/brand.ts'
import { COR_PADRAO, COR_PADRAO_DO_PAINEL, ehMarcaValida, MARCAS } from './marcas.ts'

const contraste = (a: string, b: string): number => {
  const [la, lb] = [luminancia(a), luminancia(b)]
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const FUNDO_ESCURO = '#0A0A0A'

describe('MARCAS', () => {
  it('tem a cor padrão na lista e rejeita cor de fora', () => {
    expect(ehMarcaValida(COR_PADRAO)).toBe(true)
    expect(ehMarcaValida('#123456')).toBe(false)
  })

  it('a cor padrão do painel é uma das marcas', () => {
    expect(ehMarcaValida(COR_PADRAO_DO_PAINEL)).toBe(true)
  })

  it.each(MARCAS.map((m) => [m.nome, m] as const))('%s: texto legível sobre a marca nos dois temas', (_, marca) => {
    for (const base of [marca.cor, marca.corNoEscuro]) expect(contraste(base, corDeContraste(base))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(MARCAS.map((m) => [m.nome, m] as const))('%s: a marca aparece sobre o fundo escuro', (_, marca) => {
    expect(contraste(marca.corNoEscuro, FUNDO_ESCURO)).toBeGreaterThanOrEqual(3)
  })
})
