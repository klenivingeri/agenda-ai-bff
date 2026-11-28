import { describe, expect, it } from 'vitest'
import { linkDoOrcamento, linkDoTeste } from './contato.ts'

describe('linkDoOrcamento', () => {
  it('abre a conversa com o número do Eniv e a mensagem pronta', () => {
    const link = linkDoOrcamento('5516999998888')
    expect(link.startsWith('https://wa.me/5516999998888?text=')).toBe(true)
    expect(decodeURIComponent(link)).toContain('orçamento do Eniv')
  })

  it('sem número cadastrado (ou com lixo) não quebra: abre o WhatsApp sem destinatário', () => {
    for (const vazio of ['', 'abc', '123', '5516999998888; drop']) expect(linkDoOrcamento(vazio).startsWith('https://wa.me/?text=')).toBe(true)
  })
})

describe('linkDoTeste', () => {
  it('pede os 45 dias de teste no mesmo contato', () => {
    const link = linkDoTeste('5516999998888')
    expect(link.startsWith('https://wa.me/5516999998888?text=')).toBe(true)
    expect(decodeURIComponent(link)).toContain('45 dias de teste')
  })
})
