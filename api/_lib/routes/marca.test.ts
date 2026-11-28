import { describe, expect, it } from 'vitest'
import { criarAplicacao } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32) }

async function aplicacaoComBarbearia() {
  const repositorios = new FakeRepositorios()
  await criarTenant(repositorios, { nome: 'Barber House', tenant: 'barber-house', dominio: 'barberhouse.eniv.com.br' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  return (caminho: string, host: string): Promise<Response> => aplicacao(new Request(`http://localhost/api${caminho}`, { headers: { host } }))
}

describe('marca por host', () => {
  it('o manifest sai com o nome da barbearia do host, avisando que varia por Host', async () => {
    const chamar = await aplicacaoComBarbearia()
    const resposta = await chamar('/site/manifest.webmanifest', 'barberhouse.eniv.com.br')
    expect(resposta.status).toBe(200)
    expect(resposta.headers.get('content-type')).toContain('application/manifest+json')
    expect(resposta.headers.get('vary')).toBe('Host')
    expect(await resposta.json()).toMatchObject({ name: 'Barber House' })
  })

  it('o painel tem o próprio manifest: abre em /painel, com nome e identificador próprios, e o do site segue em /', async () => {
    const chamar = await aplicacaoComBarbearia()
    const painel = await chamar('/site/manifest-painel.webmanifest', 'barberhouse.eniv.com.br')
    expect(painel.status).toBe(200)
    expect(painel.headers.get('vary')).toBe('Host')
    expect(await painel.json()).toMatchObject({ id: '/painel', name: 'Barber House Painel', start_url: '/painel', scope: '/painel' })
    expect(await (await chamar('/site/manifest.webmanifest', 'barberhouse.eniv.com.br')).json()).toMatchObject({ start_url: '/', scope: '/' })
  })

  it('host desconhecido recebe o manifest neutro, não um erro', async () => {
    const chamar = await aplicacaoComBarbearia()
    const resposta = await chamar('/site/manifest.webmanifest', 'ninguem.com.br')
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toMatchObject({ name: 'Agendamento' })
  })

  it('o host da página do Eniv recebe o nome Eniv (manifest), não o neutro nem o de uma barbearia', async () => {
    const chamar = await aplicacaoComBarbearia()
    for (const host of ['eniv.com.br', 'www.eniv.com.br']) {
      expect(await (await chamar('/site/manifest.webmanifest', host)).json()).toMatchObject({ name: 'Eniv' })
    }
  })

  it('serve o apple-touch-icon como imagem, e o padrão a quem não é de ninguém', async () => {
    const chamar = await aplicacaoComBarbearia()
    const daBarbearia = await chamar('/site/marca/apple-touch-icon.png', 'barberhouse.eniv.com.br')
    expect(daBarbearia.status).toBe(200)
    expect(daBarbearia.headers.get('content-type')).toBe('image/png')
    expect((await daBarbearia.arrayBuffer()).byteLength).toBeGreaterThan(0)
    const padrao = await chamar('/site/marca/apple-touch-icon.png', 'ninguem.com.br')
    expect(padrao.status).toBe(200)
  })

  it('recusa arquivo que não é de marca, dizendo o que foi recebido', async () => {
    const chamar = await aplicacaoComBarbearia()
    const resposta = await chamar('/site/marca/meta.json', 'barberhouse.eniv.com.br')
    expect(resposta.status).toBe(404)
    expect(await resposta.json()).toMatchObject({ erro: { codigo: 'ARQUIVO_DE_MARCA_INEXISTENTE' } })
  })
})
