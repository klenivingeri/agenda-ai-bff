import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import { FakeRepositorios } from '../repositories/fakes.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import { criarTenant } from './provisionamento.ts'
import { montarSitePublico } from './sitePublico.ts'

const OUTRO_TENANT = 'ffffffff-ffff-4fff-8fff-ffffffffffff'

function servico(tenant: string, categoriaId: ObjectId, ativo: boolean): ServicoDoc {
  return {
    _id: new ObjectId(), tenant, categoriaId, subcategoria: null, nome: 'Corte', descricao: '', preco: 40,
    duracaoBaseMin: 30, ordem: 1, ativo, restricaoCombinacao: [], perguntas: [],
  }
}

function membro(tenant: string, atende: boolean): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant, nome: 'João', email: 'joao@x.com', senhaHash: 'segredo', papel: 'BARBER', ativo: true,
    atende, horarios: [], folgas: [], permissoes: { recebeAvisos: false, confirmaContato: false }, criadoEm: new Date(),
  }
}

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa do Zé' })
  const categoria = { _id: new ObjectId(), tenant, nome: 'Cabelo', ordem: 1, subcategorias: [], ativa: true }
  repositorios.catalogo.categorias.push(categoria, { ...categoria, _id: new ObjectId(), nome: 'Vazia', ordem: 2 })
  repositorios.catalogo.servicos.push(servico(tenant, categoria._id, true), servico(tenant, categoria._id, false))
  return { repositorios, tenant, categoria }
}

describe('montarSitePublico', () => {
  it('entrega nome, aviso, catálogo ativo e só categorias com serviço ativo', async () => {
    const { repositorios, tenant } = await cenario()
    const site = await montarSitePublico(tenant, repositorios)
    expect(site.nome).toBe('Casa do Zé')
    expect(site.aviso.ativo).toBe(false)
    expect(site.categorias.map((c) => c.nome)).toEqual(['Cabelo'])
    expect(site.categorias[0]?.servicos).toHaveLength(1)
  })

  it('não vaza e-mail, hash, papel nem barbeiro que não atende', async () => {
    const { repositorios, tenant } = await cenario()
    repositorios.equipe.itens.push(membro(tenant, true), { ...membro(tenant, false), email: 'adm@x.com' })
    const site = await montarSitePublico(tenant, repositorios)
    expect(site.barbeiros).toHaveLength(1)
    expect(JSON.stringify(site)).not.toMatch(/joao@x\.com|segredo|senhaHash|papel/)
  })

  it('não mistura dados de outro tenant', async () => {
    const { repositorios } = await cenario()
    const outro = await criarTenant(repositorios, { nome: 'Outra', tenant: OUTRO_TENANT })
    expect((await montarSitePublico(outro, repositorios)).categorias).toEqual([])
  })

  it('muda a versão só quando o conteúdo muda', async () => {
    const { repositorios, tenant } = await cenario()
    const antes = await montarSitePublico(tenant, repositorios)
    expect((await montarSitePublico(tenant, repositorios)).versao).toBe(antes.versao)
    const configuracao = await repositorios.configuracoes.buscar(tenant)
    if (configuracao) configuracao.aviso = { ...configuracao.aviso, ativo: true, mensagem: 'Fechado hoje' }
    expect((await montarSitePublico(tenant, repositorios)).versao).not.toBe(antes.versao)
  })

  it('entrega o Google e o VAPID da barbearia, ou os do ambiente na falta deles, ou vazio', async () => {
    const { repositorios, tenant } = await cenario()
    expect((await montarSitePublico(tenant, repositorios)).integracoes).toEqual({ googleClientId: '', vapidPublicKey: '' })
    const padroes = { googleClientId: 'google-do-ambiente', vapidPublicKey: 'vapid-do-ambiente' }
    expect((await montarSitePublico(tenant, repositorios, padroes)).integracoes).toEqual(padroes)
    const barbearia = repositorios.barbearias.itens[0]
    if (barbearia) Object.assign(barbearia, { googleClientId: 'google-da-barbearia', vapidPublicKey: 'vapid-da-barbearia' })
    expect((await montarSitePublico(tenant, repositorios, padroes)).integracoes).toEqual({ googleClientId: 'google-da-barbearia', vapidPublicKey: 'vapid-da-barbearia' })
  })

  it('falha com 404 quando a barbearia não tem configuração', async () => {
    await expect(montarSitePublico(OUTRO_TENANT, new FakeRepositorios())).rejects.toMatchObject({ status: 404 })
  })
})
