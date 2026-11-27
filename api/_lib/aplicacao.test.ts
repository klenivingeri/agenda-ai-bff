import { describe, expect, it } from 'vitest'
import { criarAplicacao } from './aplicacao.ts'
import { FakeRepositorios } from './repositories/fakes.ts'
import { ROTAS } from './routes/index.ts'
import { criarTenant } from './services/provisionamento.ts'

const ambiente = { mongodbUri: 'x', mongodbDb: 'y', sessionSecret: 'z'.repeat(32) }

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
})
