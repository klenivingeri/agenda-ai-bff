import { describe, expect, it } from 'vitest'
import { montarManifest, montarManifestDoPainel, NOME_PADRAO_DO_APP } from './manifest.ts'

describe('montarManifest', () => {
  it('usa o nome da barbearia e aponta os ícones para a rota por host', () => {
    const manifest = montarManifest('Barber House')
    expect(manifest).toMatchObject({ name: 'Barber House', short_name: 'Barber House', start_url: '/', scope: '/', display: 'standalone' })
    const icones = manifest.icons as { src: string; purpose: string }[]
    expect(icones.map((icone) => icone.src)).toContain('/api/site/marca/icon-192.png')
    expect(icones.filter((icone) => icone.purpose === 'maskable')).toHaveLength(1)
  })

  it('sem barbearia, usa o nome neutro', () => {
    expect(montarManifest(null)).toMatchObject({ name: NOME_PADRAO_DO_APP })
    expect(montarManifest('  ')).toMatchObject({ name: NOME_PADRAO_DO_APP })
  })
})

describe('montarManifestDoPainel', () => {
  it('é outro app: abre em /painel, com id e nome próprios, e os mesmos ícones da barbearia', () => {
    const painel = montarManifestDoPainel('Barber House')
    expect(painel).toMatchObject({ id: '/painel', name: 'Barber House Painel', short_name: 'Barber House Painel', start_url: '/painel', scope: '/painel', display: 'standalone' })
    expect(painel.icons).toEqual(montarManifest('Barber House').icons)
  })

  it('o endereço inicial fica dentro do escopo, e o site do cliente segue abrindo na página inicial', () => {
    const { start_url: inicio, scope: escopo } = montarManifestDoPainel('X') as { start_url: string; scope: string }
    expect(inicio.startsWith(escopo)).toBe(true)
    expect(montarManifest('X')).toMatchObject({ start_url: '/', scope: '/' })
  })

  it('sem barbearia, usa o nome neutro', () => {
    expect(montarManifestDoPainel(null)).toMatchObject({ name: `${NOME_PADRAO_DO_APP} Painel` })
  })
})
