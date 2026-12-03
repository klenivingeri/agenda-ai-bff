import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ObjectId } from '../../models/objectId.ts'
import type { ClienteDoc } from '../../models/documentos.ts'
import { abrirBancoDeTeste, fecharBancoDeTeste, novoTenant, URL_DE_TESTE, type BancoDeTeste } from './ambienteDeIntegracao.ts'

function cliente(tenant: string, nome: string, extra: Partial<ClienteDoc> = {}): ClienteDoc {
  return { _id: new ObjectId(), tenant, clienteId: `id-${nome}`, nome, telefoneCifrado: 'x.y.z', criadoEm: new Date('2026-01-01T10:00:00Z'), ...extra }
}

describe.skipIf(!URL_DE_TESTE)('clientes no PostgreSQL: páginas e índice do telefone (precisa de TEST_DATABASE_URL)', () => {
  let banco: BancoDeTeste
  beforeAll(async () => {
    banco = await abrirBancoDeTeste()
  })
  afterAll(async () => {
    if (banco) await fecharBancoDeTeste(banco)
  })

  async function semear(tenant: string, nomes: string[]): Promise<void> {
    for (const nome of nomes) await banco.repositorios.clientes.salvar(cliente(tenant, nome))
  }

  it('ordena como o português (acento e caixa) e pagina sem repetir nem pular', async () => {
    const tenant = novoTenant()
    await semear(tenant, ['Zélia', 'álvaro', 'Ana', 'bruno', 'Álvaro Dois'])
    const repo = banco.repositorios.clientes
    const nomes = [...(await repo.listarPagina(tenant, '', 3, 0)), ...(await repo.listarPagina(tenant, '', 3, 3))].map((item) => item.nome)
    expect(nomes).toEqual(['álvaro', 'Álvaro Dois', 'Ana', 'bruno', 'Zélia'])
    expect(await repo.contar(tenant, '')).toBe(5)
  })

  it('busca por parte do nome sem diferenciar caixa, e % _ e a barra valem como texto', async () => {
    const tenant = novoTenant()
    await semear(tenant, ['Ana Souza', 'Bruno 100%', 'Caio_Neto', 'Dora\\Silva'])
    const repo = banco.repositorios.clientes
    expect((await repo.listarPagina(tenant, 'souza', 10, 0)).map((item) => item.nome)).toEqual(['Ana Souza'])
    expect(await repo.contar(tenant, 'souza')).toBe(1)
    expect(await repo.contar(tenant, '%')).toBe(1)
    expect(await repo.contar(tenant, '_')).toBe(1)
    expect(await repo.contar(tenant, '\\')).toBe(1)
    expect(await repo.contar(tenant, 'zzz')).toBe(0)
  })

  it('não mistura tenants', async () => {
    const [um, outro] = [novoTenant(), novoTenant()]
    await semear(um, ['Ana'])
    await semear(outro, ['Bia'])
    expect((await banco.repositorios.clientes.listarPagina(um, '', 10, 0)).map((item) => item.nome)).toEqual(['Ana'])
    expect(await banco.repositorios.clientes.contar(outro, '')).toBe(1)
  })

  it('por telefone traz os de índice igual e os ainda sem índice, e grava o índice', async () => {
    const tenant = novoTenant()
    const repo = banco.repositorios.clientes
    await repo.salvar(cliente(tenant, 'Igual', { telefoneHash: 'aaa' }))
    await repo.salvar(cliente(tenant, 'Outro', { telefoneHash: 'bbb' }))
    await repo.salvar(cliente(tenant, 'SemIndice'))
    const nomes = (await repo.listarPorTelefone(tenant, 'aaa')).map((item) => item.nome).sort()
    expect(nomes).toEqual(['Igual', 'SemIndice'])
    expect((await repo.buscarPorClienteId(tenant, 'id-Igual'))?.telefoneHash).toBe('aaa')
  })
})
