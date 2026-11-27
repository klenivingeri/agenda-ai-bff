import { describe, expect, it } from 'vitest'
import type { ErroApiDto, HorariosLivresDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { mongodbUri: 'x', mongodbDb: 'y', sessionSecret: 'z'.repeat(32) }

async function montar() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  const consultar = (consulta: string, cabecalhos: Record<string, string> = { 'x-tenant-id': tenant }): Promise<Response> =>
    aplicacao(new Request(`http://localhost/api/horarios${consulta}`, { headers: cabecalhos }))
  return { consultar, tenant }
}

describe('GET /horarios', () => {
  it('responde com 7 dias, mesmo sem barbeiro cadastrado', async () => {
    const { consultar } = await montar()
    const resposta = await consultar('?duracao=50')
    expect(resposta.status).toBe(200)
    const corpo = (await resposta.json()) as HorariosLivresDto
    expect(corpo.dias).toHaveLength(7)
    expect(corpo.dias.every((dia) => dia.horarios.length === 0)).toBe(true)
  })

  it.each([['', 'ausente'], ['?duracao=abc', 'abc'], ['?duracao=0', '0'], ['?duracao=-5', '-5'], ['?duracao=1.5', '1.5'], ['?duracao=721', '721']])(
    'duração inválida (%s) dá 400 e mostra o recebido',
    async (consulta, recebido) => {
      const { consultar } = await montar()
      const resposta = await consultar(consulta)
      expect(resposta.status).toBe(400)
      const erro = (await resposta.json()) as ErroApiDto
      expect(erro.erro.codigo).toBe('CAMPO_INVALIDO')
      expect(erro.erro.mensagem).toContain(recebido)
    },
  )

  it('barbeiro com formato inválido dá 400 e barbeiro desconhecido dá 404', async () => {
    const { consultar } = await montar()
    expect((await consultar('?duracao=50&barbeiro=xyz')).status).toBe(400)
    expect((await consultar(`?duracao=50&barbeiro=${'a'.repeat(24)}`)).status).toBe(404)
  })

  it('exige o tenant público válido', async () => {
    const { consultar } = await montar()
    expect((await consultar('?duracao=50', {})).status).toBe(400)
    expect((await consultar('?duracao=50', { 'x-tenant-id': 'ffffffff-ffff-4fff-8fff-ffffffffffff' })).status).toBe(404)
  })

  it('não vai para o cache do navegador', async () => {
    const { consultar } = await montar()
    expect((await consultar('?duracao=50')).headers.get('cache-control')).toBe('no-store')
  })
})
