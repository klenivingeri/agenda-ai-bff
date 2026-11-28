import { describe, expect, it } from 'vitest'
import type { EstatisticasDeServicosDto } from '../../../shared/contracts.ts'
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
}

function enviar(metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  return new Request(`http://localhost/api${caminho}`, { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  const login = await aplicacao(enviar('POST', '/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
  return { aplicacao, repositorios, cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' }
}

const pedir = (cenario: Cenario) => cenario.aplicacao(enviar('GET', '/painel/servicos/estatisticas', undefined, { cookie: cenario.cookie }))

describe('estatísticas de serviços do painel', () => {
  it('sem sessão dá 401 e barbeiro dá 403', async () => {
    const cenario = await montar()
    expect((await cenario.aplicacao(enviar('GET', '/painel/servicos/estatisticas'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    expect((await pedir(cenario)).status).toBe(403)
  })

  it('o admin recebe as faixas do período mesmo sem nenhum atendimento', async () => {
    const cenario = await montar()
    const resposta = await pedir(cenario)
    expect(resposta.status).toBe(200)
    const estatisticas = (await resposta.json()) as EstatisticasDeServicosDto
    expect(estatisticas.servicos).toEqual([])
    expect(estatisticas.dias).toEqual([])
  })
})
