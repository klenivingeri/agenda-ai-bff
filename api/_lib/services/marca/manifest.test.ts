import { describe, expect, it } from 'vitest'
import { montarManifest, NOME_PADRAO_DO_APP } from './manifest.ts'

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
