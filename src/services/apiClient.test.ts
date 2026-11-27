import { describe, expect, it } from 'vitest'
import { criarClienteApi, ErroDeApi } from './apiClient.ts'

interface ChamadaGravada {
  entrada: string
  inicio: RequestInit
}

/** Fake de `fetch`: grava as chamadas e devolve a resposta combinada (ou falha de rede). */
class FakeBuscar {
  readonly chamadas: ChamadaGravada[] = []
  private readonly resposta: Response | null

  constructor(resposta: Response | null) {
    this.resposta = resposta
  }

  readonly buscar = async (entrada: string, inicio: RequestInit): Promise<Response> => {
    this.chamadas.push({ entrada, inicio })
    if (!this.resposta) throw new TypeError('Failed to fetch')
    return this.resposta
  }
}

const TENANT = 'tenant-1'

describe('clienteApi', () => {
  it('envia o tenant, o corpo JSON e devolve a resposta', async () => {
    const fake = new FakeBuscar(Response.json({ ok: true }))
    const resposta = await criarClienteApi(fake.buscar, TENANT).chamar('/auth/login', { metodo: 'POST', corpo: { a: 1 } })
    const { entrada, inicio } = fake.chamadas[0] as ChamadaGravada
    expect(resposta).toEqual({ ok: true })
    expect(entrada).toBe('/api/auth/login')
    expect(inicio).toMatchObject({ method: 'POST', body: '{"a":1}', headers: { 'x-tenant-id': TENANT, 'content-type': 'application/json' } })
  })

  it('não envia x-tenant-id quando o tenant não está configurado', async () => {
    const fake = new FakeBuscar(Response.json({}))
    await criarClienteApi(fake.buscar, '').chamar('/site')
    expect((fake.chamadas[0]?.inicio.headers as Record<string, string>)['x-tenant-id']).toBeUndefined()
  })

  it('converte o corpo de erro da API em ErroDeApi', async () => {
    const corpo = { erro: { codigo: 'SESSAO_EXPIRADA', mensagem: 'Sua sessão expirou.' } }
    const cliente = criarClienteApi(new FakeBuscar(Response.json(corpo, { status: 401 })).buscar, TENANT)
    await expect(cliente.chamar('/auth/sessao')).rejects.toMatchObject({ status: 401, codigo: 'SESSAO_EXPIRADA', message: 'Sua sessão expirou.' })
  })

  it('descreve erro sem corpo padronizado com o status recebido', async () => {
    const cliente = criarClienteApi(new FakeBuscar(new Response('<html>', { status: 502 })).buscar, TENANT)
    await expect(cliente.chamar('/site')).rejects.toMatchObject({ status: 502, codigo: 'ERRO_DESCONHECIDO', message: expect.stringContaining('502') })
  })

  it('falha de rede vira ErroDeApi com status 0', async () => {
    const erro = await criarClienteApi(new FakeBuscar(null).buscar, TENANT).chamar('/site').catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroDeApi)
    expect(erro).toMatchObject({ status: 0, codigo: 'SEM_CONEXAO' })
  })
})
