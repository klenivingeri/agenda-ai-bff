import { describe, expect, it } from 'vitest'
import { etagDaLeitura, VersaoDosDados } from './revalidacao.ts'

describe('etagDaLeitura', () => {
  it('vale para o site, a agenda e os cadastros do admin, só em GET', () => {
    const versao = new VersaoDosDados()
    for (const caminho of ['/site', '/painel/agenda', '/painel/catalogo', '/painel/equipe', '/painel/configuracao']) {
      expect(etagDaLeitura(versao, 'GET', caminho)).not.toBeNull()
      expect(etagDaLeitura(versao, 'PUT', caminho)).toBeNull()
    }
  })

  it('não vale para leituras que dependem de quem pergunta ou do que se busca', () => {
    const versao = new VersaoDosDados()
    for (const caminho of ['/painel/clientes', '/painel/assinatura', '/auth/sessao', '/horarios']) expect(etagDaLeitura(versao, 'GET', caminho)).toBeNull()
  })

  it('uma gravação troca a versão', () => {
    const versao = new VersaoDosDados()
    const antes = etagDaLeitura(versao, 'GET', '/painel/equipe')
    versao.mudou()
    expect(etagDaLeitura(versao, 'GET', '/painel/equipe')).not.toBe(antes)
  })
})
