import { describe, expect, it } from 'vitest'
import type { ErroApiDto } from '../../../shared/contracts.ts'
import { criarAplicacao } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'

const ambiente = { mongodbUri: 'x', mongodbDb: 'y', sessionSecret: 'z'.repeat(32) }
const NAVEGADOR = '11111111-1111-4111-8111-111111111111'
const ENDERECO = 'https://fcm.googleapis.com/fcm/send/abc'
const INSCRICAO = { endpoint: ENDERECO, keys: { p256dh: 'chave-publica', auth: 'segredo' } }

async function montar() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios })
  const inscrever = (corpo: unknown): Promise<Response> =>
    aplicacao(new Request('http://localhost/api/push/inscricoes', {
      method: 'POST',
      headers: { 'x-tenant-id': tenant, 'x-cliente-id': NAVEGADOR, 'content-type': 'application/json' },
      body: JSON.stringify(corpo),
    }))
  return { inscrever, repositorios, tenant }
}

describe('POST /push/inscricoes', () => {
  it('guarda o aparelho do cliente com o ID do navegador como dono', async () => {
    const { inscrever, repositorios, tenant } = await montar()
    const resposta = await inscrever(INSCRICAO)
    expect(resposta.status).toBe(201)
    expect(repositorios.inscricoesPush.itens).toMatchObject([{ tenant, tipo: 'CLIENTE', donoId: NAVEGADOR, endpoint: ENDERECO, chaveP256dh: 'chave-publica', chaveAuth: 'segredo' }])
  })

  it('inscrever o mesmo aparelho de novo atualiza o registro em vez de duplicar', async () => {
    const { inscrever, repositorios } = await montar()
    await inscrever(INSCRICAO)
    await inscrever({ ...INSCRICAO, keys: { p256dh: 'nova', auth: 'nova-auth' } })
    expect(repositorios.inscricoesPush.itens).toHaveLength(1)
    expect(repositorios.inscricoesPush.itens[0]?.chaveP256dh).toBe('nova')
  })

  it('recusa endereço que não é https', async () => {
    const { inscrever, repositorios } = await montar()
    const resposta = await inscrever({ ...INSCRICAO, endpoint: 'http://interno.local/x' })
    expect(resposta.status).toBe(400)
    expect(((await resposta.json()) as ErroApiDto).erro.codigo).toBe('CAMPO_INVALIDO')
    expect(repositorios.inscricoesPush.itens).toEqual([])
  })

  it('recusa corpo sem as chaves', async () => {
    const { inscrever } = await montar()
    expect((await inscrever({ endpoint: ENDERECO })).status).toBe(400)
    expect((await inscrever({ endpoint: ENDERECO, keys: { p256dh: 'só uma' } })).status).toBe(400)
  })
})
