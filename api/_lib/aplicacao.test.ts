import { describe, expect, it } from 'vitest'
import { criarAplicacao } from './aplicacao.ts'
import { FakeRepositorios } from './repositories/fakes.ts'
import { ROTAS } from './routes/index.ts'
import { criarTenant } from './services/provisionamento.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32) }

async function aplicacaoDeTeste() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  return { aplicacao, tenant }
}

describe('aplicação (API)', () => {
  it('responde /api/saude sem banco', async () => {
    const { aplicacao } = await aplicacaoDeTeste()
    const resposta = await aplicacao(new Request('http://localhost/api/saude'))
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toEqual({ ok: true })
  })

  it('entrega o site público do tenant do cabeçalho', async () => {
    const { aplicacao, tenant } = await aplicacaoDeTeste()
    const resposta = await aplicacao(new Request('http://localhost/api/site', { headers: { 'x-tenant-id': tenant } }))
    expect(resposta.status).toBe(200)
    expect(await resposta.json()).toMatchObject({ nome: 'Casa' })
  })

  it('padroniza os erros: 400 sem tenant, 404 em rota desconhecida, 405 em método errado', async () => {
    const { aplicacao } = await aplicacaoDeTeste()
    const semTenant = await aplicacao(new Request('http://localhost/api/site'))
    expect(semTenant.status).toBe(400)
    expect(await semTenant.json()).toMatchObject({ erro: { codigo: 'TENANT_INVALIDO' } })
    expect((await aplicacao(new Request('http://localhost/api/nada'))).status).toBe(404)
    expect((await aplicacao(new Request('http://localhost/api/saude', { method: 'POST' }))).status).toBe(405)
  })

  it('não vaza detalhe interno em erro inesperado', async () => {
    const quebrada = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => Promise.reject(new Error('senha do banco: 123')) })
    const resposta = await quebrada(new Request('http://localhost/api/site', { headers: { 'x-tenant-id': 'a' } }))
    expect(resposta.status).toBe(500)
    expect(JSON.stringify(await resposta.json())).not.toContain('senha do banco')
  })

  describe('revalidação das leituras', () => {
    async function comContadorDeBanco() {
      const repositorios = new FakeRepositorios()
      const tenant = await criarTenant(repositorios, { nome: 'Casa' })
      let idas = 0
      const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => (idas++, repositorios) })
      const lerSite = (etag?: string) => aplicacao(new Request('http://localhost/api/site', { headers: { 'x-tenant-id': tenant, ...(etag ? { 'if-none-match': etag } : {}) } }))
      return { aplicacao, lerSite, idas: () => idas }
    }

    it('entrega o ETag e responde 304 sem ir ao banco quando o navegador já tem a versão', async () => {
      const { lerSite, idas } = await comContadorDeBanco()
      const primeira = await lerSite()
      const etag = primeira.headers.get('etag')
      expect(etag).toBeTruthy()
      expect(primeira.headers.get('cache-control')).toBe('private, no-cache')
      const antes = idas()

      const segunda = await lerSite(etag!)
      expect(segunda.status).toBe(304)
      expect(await segunda.text()).toBe('')
      expect(idas()).toBe(antes)
    })

    it('qualquer gravação muda o ETag e a leitura seguinte volta com o corpo', async () => {
      const { aplicacao, lerSite } = await comContadorDeBanco()
      const etag = (await lerSite()).headers.get('etag')!
      await aplicacao(new Request('http://localhost/api/saude', { method: 'POST' }))
      const depois = await lerSite(etag)
      expect(depois.status).toBe(200)
      expect(depois.headers.get('etag')).not.toBe(etag)
    })

    it('não guarda erro: sem tenant não há ETag', async () => {
      const { aplicacao } = await comContadorDeBanco()
      const resposta = await aplicacao(new Request('http://localhost/api/site'))
      expect(resposta.status).toBe(400)
      expect(resposta.headers.get('etag')).toBeNull()
    })
  })
})
