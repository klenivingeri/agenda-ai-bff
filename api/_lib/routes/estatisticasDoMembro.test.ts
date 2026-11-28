import { describe, expect, it } from 'vitest'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste' }

interface Cenario {
  aplicacao: AplicacaoFetch
  repositorios: FakeRepositorios
  cookie: string
  adminId: string
}

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const corpo = JSON.stringify({ credencial: 'dono@casa.com' })
  const login = await aplicacao(new Request('http://localhost/api/auth/google', { method: 'POST', body: corpo, headers: { 'content-type': 'application/json', 'x-tenant-id': tenant } }))
  return { aplicacao, repositorios, cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '', adminId: repositorios.equipe.itens[0]!._id.toHexString() }
}

const pedir = (cenario: Cenario, caminho: string, cookie: string | null = cenario.cookie) =>
  cenario.aplicacao(new Request(`http://localhost/api${caminho}`, { headers: cookie === null ? {} : { cookie } }))

describe('estatísticas de um membro', () => {
  it('sem sessão dá 401', async () => {
    const cenario = await montar()
    expect((await pedir(cenario, `/painel/equipe/${cenario.adminId}/estatisticas`, null)).status).toBe(401)
    expect((await pedir(cenario, '/painel/perfil/estatisticas', null)).status).toBe(401)
  })

  it('o admin vê as de um membro da barbearia, e um id desconhecido dá 404', async () => {
    const cenario = await montar()
    expect((await pedir(cenario, `/painel/equipe/${cenario.adminId}/estatisticas`)).status).toBe(200)
    expect((await pedir(cenario, '/painel/equipe/inexistente/estatisticas')).status).toBe(404)
  })

  it('barbeiro não vê as de outro membro (403), mas vê as próprias', async () => {
    const cenario = await montar()
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    expect((await pedir(cenario, `/painel/equipe/${cenario.adminId}/estatisticas`)).status).toBe(403)
    expect((await pedir(cenario, '/painel/perfil/estatisticas')).status).toBe(200)
  })
})
