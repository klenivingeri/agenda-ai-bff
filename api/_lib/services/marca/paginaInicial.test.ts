import { describe, expect, it } from 'vitest'
import { injetarMarcaNoHtml, paraPaginaDoPainel } from './paginaInicial.ts'

const HTML = '<head><meta name="description" content="x" /><title>Agendamento</title></head>'

describe('injetarMarcaNoHtml', () => {
  it('coloca nome, descrição e imagem da barbearia', () => {
    const saida = injetarMarcaNoHtml(HTML, 'Barber House', 'https://b.com')
    expect(saida).toContain('<title>Barber House</title>')
    expect(saida).toContain('og:title" content="Barber House"')
    expect(saida).toContain('Agende o seu horário na Barber House')
    expect(saida).toContain('og:image" content="https://b.com/api/site/marca/icon-512.png"')
  })

  it('escapa o nome para não quebrar o HTML', () => {
    expect(injetarMarcaNoHtml(HTML, 'A "B" <i>', 'https://b.com')).toContain('A &quot;B&quot; &lt;i&gt;')
  })

  it('aceita uma descrição própria (a página do Eniv) no lugar da de barbearia', () => {
    const saida = injetarMarcaNoHtml(HTML, 'Eniv', 'https://eniv.com.br', 'Agenda para barbearias.')
    expect(saida).toContain('og:description" content="Agenda para barbearias."')
    expect(saida).not.toContain('Agende o seu horário')
  })

  it('sem barbearia mantém o nome neutro', () => {
    expect(injetarMarcaNoHtml(HTML, null, 'https://b.com')).toContain('<title>Agendamento</title>')
  })
})

describe('paraPaginaDoPainel', () => {
  const COM_MANIFEST = '<head><link rel="manifest" href="/api/site/manifest.webmanifest" /><title>Barber House</title></head>'

  it('aponta para o manifest do painel e põe Painel no título', () => {
    const saida = paraPaginaDoPainel(COM_MANIFEST, 'Barber House')
    expect(saida).toContain('href="/api/site/manifest-painel.webmanifest"')
    expect(saida).not.toContain('href="/api/site/manifest.webmanifest"')
    expect(saida).toContain('<title>Barber House Painel</title>')
  })

  it('escapa o nome e usa o neutro quando não há barbearia', () => {
    expect(paraPaginaDoPainel(COM_MANIFEST, 'A "B" <i>')).toContain('A &quot;B&quot; &lt;i&gt; Painel')
    expect(paraPaginaDoPainel(COM_MANIFEST, null)).toContain('<title>Agendamento Painel</title>')
  })
})
