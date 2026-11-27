import { describe, expect, it } from 'vitest'
import { criarAplicacao } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { mongodbUri: 'x', mongodbDb: 'y', sessionSecret: 'z'.repeat(32) }
const SENHA = 'senha-longa-1'

async function montar() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com', senha: SENHA })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  return { aplicacao, tenant }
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
  it('login abre sessão com cookie HttpOnly e a consulta de sessão responde com ele', async () => {
    const { aplicacao, tenant } = await montar()
    const login = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: SENHA }, { 'x-tenant-id': tenant }))
    expect(login.status).toBe(200)
    expect(login.headers.get('set-cookie')).toMatch(/HttpOnly; SameSite=Lax/)
    const corpo = JSON.stringify(await login.json())
    expect(corpo).not.toMatch(/senhaHash|scrypt/)

    const sessao = await aplicacao(new Request('http://localhost/api/auth/sessao', { headers: { cookie: cookieDe(login) } }))
    expect(await sessao.json()).toMatchObject({ usuario: { email: 'dono@casa.com', papel: 'ADMIN' } })
  })

  it('marca o cookie como Secure atrás de HTTPS', async () => {
    const { aplicacao, tenant } = await montar()
    const cabecalhos = { 'x-tenant-id': tenant, 'x-forwarded-proto': 'https' }
    const login = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: SENHA }, cabecalhos))
    expect(login.headers.get('set-cookie')).toMatch(/; Secure/)
  })

  it('credencial errada dá 401 sem cookie; corpo sem JSON dá 415; campo faltando dá 400 sem eco da senha', async () => {
    const { aplicacao, tenant } = await montar()
    const errada = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: 'errada-123' }, { 'x-tenant-id': tenant }))
    expect(errada.status).toBe(401)
    expect(errada.headers.get('set-cookie')).toBeNull()
    const semJson = new Request('http://localhost/api/auth/login', { method: 'POST', headers: { 'x-tenant-id': tenant }, body: 'email=a' })
    expect((await aplicacao(semJson)).status).toBe(415)
    const semSenha = await aplicacao(post('/auth/login', { email: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
    expect(semSenha.status).toBe(400)
  })

  it('sessão sem cookie dá 401; logout apaga o cookie', async () => {
    const { aplicacao } = await montar()
    expect((await aplicacao(new Request('http://localhost/api/auth/sessao'))).status).toBe(401)
    const logout = await aplicacao(post('/auth/logout', {}))
    expect(logout.headers.get('set-cookie')).toMatch(/Max-Age=0/)
  })

  it('troca a senha logado e o login passa a exigir a nova', async () => {
    const { aplicacao, tenant } = await montar()
    const login = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: SENHA }, { 'x-tenant-id': tenant }))
    const troca = await aplicacao(post('/auth/senha', { senhaAtual: SENHA, novaSenha: 'nova-senha-77' }, { cookie: cookieDe(login) }))
    expect(troca.status).toBe(200)
    const antiga = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: SENHA }, { 'x-tenant-id': tenant }))
    const nova = await aplicacao(post('/auth/login', { email: 'dono@casa.com', senha: 'nova-senha-77' }, { 'x-tenant-id': tenant }))
    expect([antiga.status, nova.status]).toEqual([401, 200])
  })
})
