import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import { ErroHttp } from '../http/ErroHttp.ts'
import { FakeRepositorioBarbearias } from '../repositories/fakes.ts'
import { resolverTenantPublico } from './tenant.ts'

const TENANT = '0b9c3c1e-6f1d-4c1a-9a53-0f4f8f6f2a11'

function requisicaoCom(tenant?: string): Request {
  return new Request('http://localhost/api/site', { headers: tenant ? { 'x-tenant-id': tenant } : {} })
}

async function barbeariasCom(ativa: boolean): Promise<FakeRepositorioBarbearias> {
  const repositorio = new FakeRepositorioBarbearias()
  await repositorio.criar({ _id: new ObjectId(), tenant: TENANT, nome: 'Casa', ativa, criadoEm: new Date() })
  return repositorio
}

async function codigoDoErro(promessa: Promise<unknown>): Promise<string> {
  const erro = await promessa.catch((e: unknown) => e)
  if (!(erro instanceof ErroHttp)) throw new Error('Esperava um ErroHttp')
  return `${erro.status} ${erro.codigo}`
}

describe('resolverTenantPublico', () => {
  it('aceita o tenant de uma barbearia ativa, em qualquer caixa', async () => {
    const barbearias = await barbeariasCom(true)
    expect(await resolverTenantPublico(requisicaoCom(TENANT.toUpperCase()), barbearias)).toBe(TENANT)
  })

  it('aceita um slug como tenant', async () => {
    const barbearias = new FakeRepositorioBarbearias()
    await barbearias.criar({ _id: new ObjectId(), tenant: 'casa-do-joao', nome: 'Casa', ativa: true, criadoEm: new Date() })
    expect(await resolverTenantPublico(requisicaoCom('Casa-Do-Joao'), barbearias)).toBe('casa-do-joao')
  })

  it('recusa cabeçalho ausente ou fora do formato de slug', async () => {
    const barbearias = await barbeariasCom(true)
    expect(await codigoDoErro(resolverTenantPublico(requisicaoCom(), barbearias))).toBe('400 TENANT_INVALIDO')
    expect(await codigoDoErro(resolverTenantPublico(requisicaoCom('{"$ne":""}'), barbearias))).toBe('400 TENANT_INVALIDO')
    expect(await codigoDoErro(resolverTenantPublico(requisicaoCom('a'.repeat(64)), barbearias))).toBe('400 TENANT_INVALIDO')
    expect(await codigoDoErro(resolverTenantPublico(requisicaoCom('-casa'), barbearias))).toBe('400 TENANT_INVALIDO')
  })

  it('resolve pelo host, sem porta e em qualquer caixa, sem precisar do cabeçalho', async () => {
    const barbearias = new FakeRepositorioBarbearias()
    await barbearias.criar({ _id: new ObjectId(), tenant: 'casa-do-joao', nome: 'Casa', ativa: true, criadoEm: new Date(), dominios: ['casa.com.br'] })
    const requisicao = new Request('http://localhost/api/site', { headers: { host: 'Casa.com.br:443' } })
    expect(await resolverTenantPublico(requisicao, barbearias)).toBe('casa-do-joao')
  })

  it('o host cadastrado vale mais que um cabeçalho de outro tenant', async () => {
    const barbearias = new FakeRepositorioBarbearias()
    await barbearias.criar({ _id: new ObjectId(), tenant: 'casa-do-joao', nome: 'Casa', ativa: true, criadoEm: new Date(), dominios: ['casa.com.br'] })
    await barbearias.criar({ _id: new ObjectId(), tenant: 'outra', nome: 'Outra', ativa: true, criadoEm: new Date() })
    const requisicao = new Request('http://localhost/api/site', { headers: { host: 'casa.com.br', 'x-tenant-id': 'outra' } })
    expect(await resolverTenantPublico(requisicao, barbearias)).toBe('casa-do-joao')
  })

  it('fora do desenvolvimento local, o cabeçalho é ignorado: host desconhecido ou de barbearia inativa é 404', async () => {
    const barbearias = new FakeRepositorioBarbearias()
    await barbearias.criar({ _id: new ObjectId(), tenant: 'casa-do-joao', nome: 'Casa', ativa: false, criadoEm: new Date(), dominios: ['casa.com.br'] })
    await barbearias.criar({ _id: new ObjectId(), tenant: 'outra', nome: 'Outra', ativa: true, criadoEm: new Date() })
    const inativa = new Request('http://localhost/api/site', { headers: { host: 'casa.com.br', 'x-tenant-id': 'outra' } })
    const desconhecido = new Request('http://localhost/api/site', { headers: { host: 'ninguem.com.br', 'x-tenant-id': 'outra' } })
    expect(await codigoDoErro(resolverTenantPublico(inativa, barbearias))).toBe('404 TENANT_NAO_ENCONTRADO')
    expect(await codigoDoErro(resolverTenantPublico(desconhecido, barbearias))).toBe('404 TENANT_NAO_ENCONTRADO')
  })

  it('recusa barbearia desconhecida ou inativa', async () => {
    const inativa = await barbeariasCom(false)
    expect(await codigoDoErro(resolverTenantPublico(requisicaoCom(TENANT), inativa))).toBe('404 TENANT_NAO_ENCONTRADO')
  })
})
