import { describe, expect, it } from 'vitest'
import type { CatalogoAdminDto, CategoriaAdminDto, ServicoAdminDto } from '../../../shared/contracts.ts'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste' }

interface Cenario {
  aplicacao: AplicacaoFetch
  repositorios: FakeRepositorios
  tenant: string
  cookie: string
}

function enviar(metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  return new Request(`http://localhost/api${caminho}`, { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function entrar(aplicacao: AplicacaoFetch, tenant: string): Promise<string> {
  const resposta = await aplicacao(enviar('POST', '/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
  return (resposta.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
}

async function montar(): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const aplicacao = criarAplicacao({ ambiente, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste })
  return { aplicacao, repositorios, tenant, cookie: await entrar(aplicacao, tenant) }
}

const comCookie = (cenario: Cenario): Record<string, string> => ({ cookie: cenario.cookie })

async function criarCategoriaPronta(cenario: Cenario, nome = 'Cabelo', subcategorias: string[] = []): Promise<CategoriaAdminDto> {
  const resposta = await cenario.aplicacao(enviar('POST', '/painel/categorias', { nome, subcategorias, ativa: true }, comCookie(cenario)))
  return (await resposta.json()) as CategoriaAdminDto
}

const corpoDeServico = (categoriaId: string, extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  categoriaId,
  subcategoria: null,
  nome: 'Corte',
  descricao: '',
  preco: 40,
  duracaoBaseMin: 30,
  ativo: true,
  perguntas: [],
  ...extra,
})

const OPCAO_NEUTRA = { rotulo: 'A', ajusteDuracaoMin: 0, ajustePreco: 0 }

describe('catálogo do painel: acesso', () => {
  it('sem sessão dá 401 e barbeiro dá 403, sem tocar no banco', async () => {
    const cenario = await montar()
    expect((await cenario.aplicacao(enviar('GET', '/painel/catalogo'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'BARBER'
    const resposta = await cenario.aplicacao(enviar('POST', '/painel/categorias', { nome: 'X', subcategorias: [], ativa: true }, comCookie(cenario)))
    expect(resposta.status).toBe(403)
    expect(cenario.repositorios.catalogo.categorias).toHaveLength(0)
  })
})

describe('categorias', () => {
  it('cria em ordem crescente, lista com as inativas e recusa nome repetido sem olhar a caixa', async () => {
    const cenario = await montar()
    const primeira = await criarCategoriaPronta(cenario, 'Cabelo')
    const segunda = await criarCategoriaPronta(cenario, 'Barba')
    expect([primeira.ordem, segunda.ordem]).toEqual([0, 1])
    const repetida = await cenario.aplicacao(enviar('POST', '/painel/categorias', { nome: ' cabelo ', subcategorias: [], ativa: true }, comCookie(cenario)))
    expect(repetida.status).toBe(409)
    await cenario.aplicacao(enviar('PUT', `/painel/categorias/${segunda.id}`, { nome: 'Barba', subcategorias: [], ativa: false }, comCookie(cenario)))
    const lista = (await (await cenario.aplicacao(enviar('GET', '/painel/catalogo', undefined, comCookie(cenario)))).json()) as CatalogoAdminDto
    expect(lista.categorias.map((c) => [c.nome, c.ativa])).toEqual([['Cabelo', true], ['Barba', false]])
  })

  it('valida o corpo com o valor recebido na mensagem e não encontra id inexistente', async () => {
    const cenario = await montar()
    const invalida = await cenario.aplicacao(enviar('POST', '/painel/categorias', { nome: '', subcategorias: [], ativa: true }, comCookie(cenario)))
    expect(invalida.status).toBe(400)
    expect(await invalida.json()).toMatchObject({ erro: { mensagem: expect.stringContaining('recebido: ""') } })
    const repetidas = await cenario.aplicacao(enviar('POST', '/painel/categorias', { nome: 'X', subcategorias: ['A', 'a'], ativa: true }, comCookie(cenario)))
    expect(repetidas.status).toBe(400)
    const inexistente = await cenario.aplicacao(enviar('PUT', '/painel/categorias/nao-e-id', { nome: 'X', subcategorias: [], ativa: true }, comCookie(cenario)))
    expect(inexistente.status).toBe(404)
  })

  it('não deixa remover subcategoria que ainda tem serviço', async () => {
    const cenario = await montar()
    const categoria = await criarCategoriaPronta(cenario, 'Cabelo', ['Social'])
    await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico(categoria.id, { subcategoria: 'Social' }), comCookie(cenario)))
    const resposta = await cenario.aplicacao(enviar('PUT', `/painel/categorias/${categoria.id}`, { nome: 'Cabelo', subcategorias: [], ativa: true }, comCookie(cenario)))
    expect(resposta.status).toBe(409)
    expect(await resposta.json()).toMatchObject({ erro: { codigo: 'SUBCATEGORIA_EM_USO' } })
  })
})

describe('serviços', () => {
  it('cria com perguntas (ids gerados), edita mantendo ordem e ids, e some do site ao desativar', async () => {
    const cenario = await montar()
    const categoria = await criarCategoriaPronta(cenario)
    const pergunta = { enunciado: 'Tamanho', opcoes: [OPCAO_NEUTRA, { rotulo: 'Longo', ajusteDuracaoMin: 30, ajustePreco: 20.5 }] }
    const criado = await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico(categoria.id, { perguntas: [pergunta] }), comCookie(cenario)))
    expect(criado.status).toBe(201)
    const servico = (await criado.json()) as ServicoAdminDto
    expect(servico.perguntas[0]?.id).toMatch(/\S+/)

    const novoCorpo = corpoDeServico(categoria.id, { nome: 'Corte novo', ativo: false, perguntas: servico.perguntas })
    const editado = await cenario.aplicacao(enviar('PUT', `/painel/servicos/${servico.id}`, novoCorpo, comCookie(cenario)))
    const depois = (await editado.json()) as ServicoAdminDto
    expect([depois.nome, depois.ordem, depois.perguntas[0]?.id]).toEqual(['Corte novo', servico.ordem, servico.perguntas[0]?.id])
    const site = await cenario.aplicacao(enviar('GET', '/site', undefined, { 'x-tenant-id': cenario.tenant }))
    expect(await site.json()).toMatchObject({ categorias: [] })
  })

  it.each([
    ['preço negativo', { preco: -1 }],
    ['preço com fração de centavo', { preco: 10.005 }],
    ['duração zero', { duracaoBaseMin: 0 }],
    ['duração fracionada', { duracaoBaseMin: 30.5 }],
    ['subcategoria que a categoria não tem', { subcategoria: 'Inexistente' }],
    ['pergunta com uma só opção', { perguntas: [{ enunciado: 'P', opcoes: [OPCAO_NEUTRA] }] }],
    ['respostas que zeram a duração', { duracaoBaseMin: 10, perguntas: [{ enunciado: 'P', opcoes: [{ ...OPCAO_NEUTRA, ajusteDuracaoMin: -10 }, { ...OPCAO_NEUTRA, rotulo: 'B' }] }] }],
  ])('recusa %s com 400', async (_nome, extra) => {
    const cenario = await montar()
    const categoria = await criarCategoriaPronta(cenario)
    const resposta = await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico(categoria.id, extra), comCookie(cenario)))
    expect(resposta.status).toBe(400)
    expect(cenario.repositorios.catalogo.servicos).toHaveLength(0)
  })

  it('recusa categoria inexistente (404) e nome repetido na mesma categoria (409)', async () => {
    const cenario = await montar()
    const categoria = await criarCategoriaPronta(cenario)
    const semCategoria = await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico('0'.repeat(24)), comCookie(cenario)))
    expect(semCategoria.status).toBe(404)
    await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico(categoria.id), comCookie(cenario)))
    const repetido = await cenario.aplicacao(enviar('POST', '/painel/servicos', corpoDeServico(categoria.id, { nome: 'CORTE' }), comCookie(cenario)))
    expect(repetido.status).toBe(409)
  })
})
