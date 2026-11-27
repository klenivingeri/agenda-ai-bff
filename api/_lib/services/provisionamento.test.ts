import { describe, expect, it } from 'vitest'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { conferirSenha } from './senha.ts'
import { adicionarDominioAoTenant, criarAdmin, criarTenant, gerarChavesVapidDoTenant, normalizarDominio, normalizarEmail } from './provisionamento.ts'

describe('provisionamento', () => {
  it('cria a barbearia com a configuração padrão', async () => {
    const repositorios = new FakeRepositorios()
    const tenant = await criarTenant(repositorios, { nome: 'Casa' })
    expect(await repositorios.barbearias.buscarAtiva(tenant)).not.toBeNull()
    expect((await repositorios.configuracoes.buscar(tenant))?.fusoHorario).toBe('America/Sao_Paulo')
  })

  it('aceita o nome da pasta de branding como tenant', async () => {
    const repositorios = new FakeRepositorios()
    expect(await criarTenant(repositorios, { nome: 'Casa', tenant: 'casa-do-joao' })).toBe('casa-do-joao')
    expect(await repositorios.barbearias.buscarAtiva('casa-do-joao')).not.toBeNull()
  })

  it('recusa tenant fora do formato, dizendo o valor recebido', async () => {
    const pedido = { nome: 'Casa', tenant: 'Casa do João' }
    await expect(criarTenant(new FakeRepositorios(), pedido)).rejects.toThrow('"Casa do João"')
  })

  it('normaliza o domínio e recusa o que não é um host', () => {
    expect(normalizarDominio(' HTTPS://Casa.com.br:443/agenda?x=1 ')).toBe('casa.com.br')
    expect(() => normalizarDominio('casa')).toThrow('"casa"')
    expect(() => normalizarDominio('casa com.br')).toThrow('Esperado: um host')
  })

  it('cria a barbearia com domínio e acrescenta outros sem repetir', async () => {
    const repositorios = new FakeRepositorios()
    const tenant = await criarTenant(repositorios, { nome: 'Casa', dominio: 'Casa.vercel.app' })
    await adicionarDominioAoTenant(repositorios, tenant, 'casa.com.br')
    await adicionarDominioAoTenant(repositorios, tenant, 'casa.com.br')
    expect((await repositorios.barbearias.buscarAtiva(tenant))?.dominios).toEqual(['casa.vercel.app', 'casa.com.br'])
    await expect(adicionarDominioAoTenant(repositorios, 'nao-existe', 'x.com.br')).rejects.toThrow('"nao-existe"')
  })

  it('guarda o par VAPID com a privada cifrada e não troca um par existente', async () => {
    const repositorios = new FakeRepositorios()
    const tenant = await criarTenant(repositorios, { nome: 'Casa' })
    const chave = 'ab'.repeat(32)
    expect(await gerarChavesVapidDoTenant(repositorios, tenant, chave)).toBe(true)
    const guardada = await repositorios.barbearias.buscarAtiva(tenant)
    expect(guardada?.vapidPublicKey).toMatch(/^[A-Za-z0-9_-]{87}$/)
    expect(guardada?.vapidPrivadaCifrada).not.toContain(guardada?.vapidPublicKey ?? 'x')
    expect(await gerarChavesVapidDoTenant(repositorios, tenant, chave)).toBe(false)
    expect((await repositorios.barbearias.buscarAtiva(tenant))?.vapidPublicKey).toBe(guardada?.vapidPublicKey)
  })

  it('cria o admin com e-mail normalizado e senha em hash', async () => {
    const repositorios = new FakeRepositorios()
    const tenant = await criarTenant(repositorios, { nome: 'Casa' })
    await criarAdmin(repositorios, { tenant, nome: 'Dono', email: '  Dono@Casa.COM ', senha: 'senha-longa-1' })
    const admin = await repositorios.equipe.buscarPorEmail(tenant, 'dono@casa.com')
    expect(admin?.papel).toBe('ADMIN')
    expect(admin?.senhaHash).not.toContain('senha-longa-1')
    expect(await conferirSenha('senha-longa-1', admin?.senhaHash ?? '')).toBe(true)
  })

  it('recusa admin de barbearia que não existe, dizendo o tenant recebido', async () => {
    const pedido = { tenant: 'inexistente', nome: 'Dono', email: 'a@b.com', senha: 'senha-longa-1' }
    await expect(criarAdmin(new FakeRepositorios(), pedido)).rejects.toThrow(/"inexistente"/)
  })

  it('recusa e-mail inválido dizendo o valor recebido', () => {
    expect(() => normalizarEmail('sem-arroba')).toThrow(/"sem-arroba".*nome@dominio\.com/)
  })
})
