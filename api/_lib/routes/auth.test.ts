import { describe, expect, it } from 'vitest'
import { criarAplicacao } from '../aplicacao.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import type { VerificadorGoogle } from '../services/googleVerificador.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'
import { ROTAS } from './index.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste' }

/** Como o Google: aceita a credencial de teste (o e-mail) e recusa a "invalida". */
const verificar: VerificadorGoogle = async (credencial, clientId) => {
  if (credencial === 'invalida') throw new ErroHttp(401, 'CREDENCIAL_GOOGLE_INVALIDA', 'Credencial do Google inválida.')
  return verificarGoogleDeTeste(credencial, clientId)
}

async function montar(comGoogle = true) {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: comGoogle ? verificar : undefined })
  return { aplicacao, repositorios, tenant }
}

function post(caminho: string, corpo: unknown, cabecalhos: Record<string, string> = {}): Request {
  return new Request(`http://localhost/api${caminho}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...cabecalhos },
    body: JSON.stringify(corpo),
  })
}

function cookieDe(resposta: Response): string {
  return (resposta.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
}

describe('rotas de autenticação', () => {
  it('quem está na equipe entra com o Google: cookie HttpOnly e a consulta de sessão responde com ele', async () => {
    const { aplicacao, tenant } = await montar()
    const login = await aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
    expect(login.status).toBe(200)
    expect(login.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax/)

    const sessao = await aplicacao(new Request('http://localhost/api/auth/sessao', { headers: { cookie: cookieDe(login) } }))
    expect(await sessao.json()).toMatchObject({ usuario: { email: 'dono@casa.com', papel: 'ADMIN' } })
  })

  it('o primeiro login grava o sub da conta; outra conta Google com o mesmo e-mail é barrada depois', async () => {
    const { aplicacao, repositorios, tenant } = await montar()
    await aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
    expect((await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com'))?.googleSub).toBe('sub-dono@casa.com')
    repositorios.equipe.itens[0]!.googleSub = 'sub-de-outra-conta'
    const negado = await aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
    expect([negado.status, negado.headers.get('set-cookie')]).toEqual([403, null])
  })

  it('e-mail fora da equipe ou de membro bloqueado dá 403 sem cookie', async () => {
    const { aplicacao, repositorios, tenant } = await montar()
    const estranho = await aplicacao(post('/auth/google', { credencial: 'estranho@gmail.com' }, { 'x-tenant-id': tenant }))
    expect([estranho.status, estranho.headers.get('set-cookie')]).toEqual([403, null])
    repositorios.equipe.itens[0]!.ativo = false
    expect((await aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))).status).toBe(403)
  })

  it('marca o cookie como Secure atrás de HTTPS', async () => {
    const { aplicacao, tenant } = await montar()
    const login = await aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant, 'x-forwarded-proto': 'https' }))
    expect(login.headers.get('set-cookie')).toMatch(/; Secure/)
  })

  it('credencial recusada pelo Google dá 401; corpo sem JSON dá 415; sem credencial dá 400; sem Google configurado dá 503', async () => {
    const { aplicacao, tenant } = await montar()
    const cabecalhos = { 'x-tenant-id': tenant }
    expect((await aplicacao(post('/auth/google', { credencial: 'invalida' }, cabecalhos))).status).toBe(401)
    const semJson = new Request('http://localhost/api/auth/google', { method: 'POST', headers: cabecalhos, body: 'credencial=a' })
    expect((await aplicacao(semJson)).status).toBe(415)
    expect((await aplicacao(post('/auth/google', {}, cabecalhos))).status).toBe(400)
    const semGoogle = await montar(false)
    expect((await semGoogle.aplicacao(post('/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': semGoogle.tenant }))).status).toBe(503)
  })

  it('sessão sem cookie dá 401; logout apaga o cookie', async () => {
    const { aplicacao } = await montar()
    expect((await aplicacao(new Request('http://localhost/api/auth/sessao'))).status).toBe(401)
    const logout = await aplicacao(post('/auth/logout', {}))
    expect(logout.headers.get('set-cookie')).toMatch(/Max-Age=0/)
  })

  it('a antiga rota de login por senha não existe mais', async () => {
    const { aplicacao, tenant } = await montar()
    expect((await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: 'x' }, { 'x-tenant-id': tenant }))).status).toBe(404)
  })
})
