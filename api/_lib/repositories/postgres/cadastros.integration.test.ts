import { ObjectId } from '../../models/objectId.ts'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adicionarDominioAoTenant, criarTenant } from '../../services/provisionamento.ts'
import type { CategoriaDoc, ClienteDoc, EstatisticaMensalDoc, InscricaoPushDoc, ServicoDoc } from '../../models/documentos.ts'
import { abrirBancoDeTeste, fecharBancoDeTeste, membroDeTeste, novoTenant, URL_DE_TESTE, type BancoDeTeste } from './ambienteDeIntegracao.ts'

function categoria(tenant: string, nome: string, ordem: number): CategoriaDoc {
  return { _id: new ObjectId(), tenant, nome, ordem, subcategorias: ['Social', 'Degradê'], ativa: true }
}

function servico(tenant: string, categoriaId: ObjectId, nome: string, ordem: number): ServicoDoc {
  const pergunta = { id: 'p1', enunciado: 'Qual?', opcoes: [{ rotulo: 'Curto', ajusteDuracaoMin: 10, ajustePreco: 5 }] }
  return { _id: new ObjectId(), tenant, categoriaId, subcategoria: 'Social', nome, descricao: 'Corte', preco: 42.5, duracaoBaseMin: 30, ordem, ativo: true, restricaoCombinacao: [], perguntas: [pergunta] }
}

describe.skipIf(!URL_DE_TESTE)('repositórios PostgreSQL de cadastro (precisa de TEST_DATABASE_URL)', () => {
  let banco: BancoDeTeste
  beforeAll(async () => {
    banco = await abrirBancoDeTeste()
  })
  afterAll(async () => {
    if (banco) await fecharBancoDeTeste(banco)
  })

  describe('barbearias e configuração', () => {
    it('cria o tenant com host e acha a barbearia ativa por ele', async () => {
      const tenant = novoTenant()
      const host = `${tenant}.exemplo.com.br`
      await criarTenant(banco.repositorios, { nome: 'Casa', tenant, dominio: host })
      const achada = await banco.repositorios.barbearias.buscarAtivaPorDominio(host)
      expect(achada).toMatchObject({ tenant, nome: 'Casa', ativa: true, dominios: [host] })
      expect(achada?._id).toBeInstanceOf(ObjectId)
      expect(await banco.repositorios.barbearias.buscarAtivaPorDominio('nao-existe.exemplo.com')).toBeNull()
    })

    it('repetir o host na mesma barbearia é aceito, e em outra barbearia é recusado', async () => {
      const [dono, outro] = [novoTenant(), novoTenant()]
      const host = `${dono}.exemplo.com.br`
      await criarTenant(banco.repositorios, { nome: 'Dono', tenant: dono, dominio: host })
      await criarTenant(banco.repositorios, { nome: 'Outro', tenant: outro })
      expect(await adicionarDominioAoTenant(banco.repositorios, dono, host)).toBe(host)
      await expect(adicionarDominioAoTenant(banco.repositorios, outro, host)).rejects.toThrow(/já pertence a outra barbearia/)
      await expect(adicionarDominioAoTenant(banco.repositorios, 'tenant-que-nao-existe', 'x.exemplo.com')).rejects.toThrow(/Barbearia não encontrada/)
    })

    it('guarda a assinatura, acha a barbearia pela assinatura do Mercado Pago e grava as chaves VAPID só uma vez', async () => {
      const tenant = novoTenant()
      await criarTenant(banco.repositorios, { nome: 'Casa', tenant })
      const assinatura = { periodo: 'mensal' as const, inicio: new Date('2026-11-21T00:00:00Z'), validaAte: new Date('2026-12-20T00:00:00Z'), funcionariosPermitidos: 3, mercadoPago: { preapprovalId: `pre-${tenant}`, status: 'authorized' } }
      expect(await banco.repositorios.barbearias.gravarAssinatura(tenant, assinatura)).toBe(true)
      expect((await banco.repositorios.barbearias.buscarAtiva(tenant))?.assinatura).toEqual(assinatura)
      expect((await banco.repositorios.barbearias.buscarPorAssinaturaDoMercadoPago(`pre-${tenant}`))?.tenant).toBe(tenant)
      expect(await banco.repositorios.barbearias.buscarPorAssinaturaDoMercadoPago('outra')).toBeNull()
      expect(await banco.repositorios.barbearias.gravarChavesVapidSeAusentes(tenant, 'publica', 'privada')).toBe(true)
      expect(await banco.repositorios.barbearias.gravarChavesVapidSeAusentes(tenant, 'outra', 'outra')).toBe(false)
      expect(await banco.repositorios.barbearias.gravarAssinatura('tenant-que-nao-existe', assinatura)).toBe(false)
    })

    it('a configuração volta com as datas do aviso revividas e só muda dentro do tenant', async () => {
      const tenant = novoTenant()
      await criarTenant(banco.repositorios, { nome: 'Casa', tenant })
      const configuracao = await banco.repositorios.configuracoes.buscar(tenant)
      if (!configuracao) throw new Error('configuração ausente')
      expect(configuracao.aviso.inicio).toBeNull()
      const inicio = new Date('2026-12-01T10:00:00Z')
      await banco.repositorios.configuracoes.salvar({ ...configuracao, aviso: { ...configuracao.aviso, ativo: true, inicio }, whatsappBarbearia: '5511999990000' })
      const salva = await banco.repositorios.configuracoes.buscar(tenant)
      expect(salva?.aviso.inicio).toEqual(inicio)
      expect(salva).toMatchObject({ whatsappBarbearia: '5511999990000', _id: configuracao._id })
      await banco.repositorios.configuracoes.salvar({ ...configuracao, tenant: 'outro-tenant', whatsappBarbearia: 'invasor' })
      expect((await banco.repositorios.configuracoes.buscar(tenant))?.whatsappBarbearia).toBe('5511999990000')
    })

    it('sem as linhas do painel, a cobrança vem vazia; com elas, lê os valores', async () => {
      await banco.pool.query("DELETE FROM sistema WHERE id = 'valores'")
      expect(await banco.repositorios.sistema.lerCobranca()).toEqual({ valoresPadrao: { adminCentavos: undefined, funcionarioCentavos: undefined, ilimitadoCentavos: undefined } })
      await banco.pool.query("INSERT INTO sistema (id, conteudo) VALUES ('valores', '{\"adminCentavos\":9000,\"funcionarioCentavos\":2000,\"ilimitadoCentavos\":12000}')")
      expect(await banco.repositorios.sistema.lerCobranca()).toEqual({ valoresPadrao: { adminCentavos: 9000, funcionarioCentavos: 2000, ilimitadoCentavos: 12000 } })
      await banco.pool.query("DELETE FROM sistema WHERE id = 'valores'")
    })
  })

  describe('catálogo', () => {
    it('lista pela ordem de exibição e filtra os inativos nas listagens públicas', async () => {
      const tenant = novoTenant()
      const [barbas, cabelos, escondida] = [categoria(tenant, 'Barbas', 2), categoria(tenant, 'Cabelos', 1), { ...categoria(tenant, 'Escondida', 0), ativa: false }]
      for (const item of [barbas, cabelos, escondida]) await banco.repositorios.catalogo.salvarCategoria(item)
      expect((await banco.repositorios.catalogo.listarCategoriasAtivas(tenant)).map((item) => item.nome)).toEqual(['Cabelos', 'Barbas'])
      expect((await banco.repositorios.catalogo.listarCategorias(tenant)).map((item) => item.nome)).toEqual(['Escondida', 'Cabelos', 'Barbas'])
    })

    it('salvar de novo atualiza em vez de duplicar, e não toca o registro de outro tenant', async () => {
      const [dono, intruso] = [novoTenant(), novoTenant()]
      const original = categoria(dono, 'Cabelos', 1)
      await banco.repositorios.catalogo.salvarCategoria(original)
      await banco.repositorios.catalogo.salvarCategoria({ ...original, nome: 'Cabelos 2' })
      await banco.repositorios.catalogo.salvarCategoria({ ...original, tenant: intruso, nome: 'Invasor' })
      expect((await banco.repositorios.catalogo.listarCategorias(dono)).map((item) => item.nome)).toEqual(['Cabelos 2'])
      expect(await banco.repositorios.catalogo.listarCategorias(intruso)).toHaveLength(0)
    })

    it('o serviço volta com ObjectId, preço decimal e perguntas; id inválido não acha nada', async () => {
      const tenant = novoTenant()
      const cabelos = categoria(tenant, 'Cabelos', 1)
      await banco.repositorios.catalogo.salvarCategoria(cabelos)
      const corte = servico(tenant, cabelos._id, 'Corte', 1)
      await banco.repositorios.catalogo.salvarServico(corte)
      expect(await banco.repositorios.catalogo.buscarServico(tenant, corte._id.toHexString())).toEqual(corte)
      expect(await banco.repositorios.catalogo.buscarServico(tenant, corte._id.toHexString().toUpperCase())).toEqual(corte)
      expect(await banco.repositorios.catalogo.buscarServico(tenant, 'isto-nao-e-id')).toBeNull()
      expect(await banco.repositorios.catalogo.buscarCategoria(tenant, cabelos._id.toHexString())).toEqual(cabelos)
      expect(await banco.repositorios.catalogo.listarServicosAtivos(tenant)).toEqual([corte])
    })

    it('recusa dois serviços com o mesmo nome na mesma categoria', async () => {
      const tenant = novoTenant()
      const cabelos = categoria(tenant, 'Cabelos', 1)
      await banco.repositorios.catalogo.salvarCategoria(cabelos)
      await banco.repositorios.catalogo.salvarServico(servico(tenant, cabelos._id, 'Corte', 1))
      await expect(banco.repositorios.catalogo.salvarServico(servico(tenant, cabelos._id, 'Corte', 2))).rejects.toThrow()
    })
  })

  describe('equipe', () => {
    it('cria, busca por e-mail e id, e vincula o Google e atualiza a cor', async () => {
      const tenant = novoTenant()
      const membro = membroDeTeste(tenant, { email: 'joao@x.com' })
      await banco.repositorios.equipe.criar(membro)
      expect(await banco.repositorios.equipe.buscarPorEmail(tenant, 'joao@x.com')).toEqual(membro)
      expect(await banco.repositorios.equipe.buscarPorId(tenant, membro._id.toHexString())).toEqual(membro)
      await banco.repositorios.equipe.vincularGoogle(tenant, membro._id.toHexString(), 'sub-123')
      await banco.repositorios.equipe.atualizarCorDoPainel(tenant, membro._id.toHexString(), '#ff0000')
      expect(await banco.repositorios.equipe.buscarPorId(tenant, membro._id.toHexString())).toMatchObject({ googleSub: 'sub-123', corDoPainel: '#ff0000' })
      expect(await banco.repositorios.equipe.buscarPorId('outro-tenant', membro._id.toHexString())).toBeNull()
    })

    it('lista os barbeiros ativos que atendem, em ordem de nome, e recusa e-mail repetido', async () => {
      const tenant = novoTenant()
      const [zeca, ana, admin, inativo] = [membroDeTeste(tenant, { nome: 'Zeca' }), membroDeTeste(tenant, { nome: 'Ana' }), membroDeTeste(tenant, { nome: 'Admin', atende: false }), membroDeTeste(tenant, { nome: 'Inativo', ativo: false })]
      for (const membro of [zeca, ana, admin, inativo]) await banco.repositorios.equipe.criar(membro)
      expect((await banco.repositorios.equipe.listarBarbeirosAtivos(tenant)).map((membro) => membro.nome)).toEqual(['Ana', 'Zeca'])
      expect(await banco.repositorios.equipe.listar(tenant)).toHaveLength(4)
      await expect(banco.repositorios.equipe.criar(membroDeTeste(tenant, { email: zeca.email }))).rejects.toThrow()
    })

    it('salvar substitui o membro inteiro dentro do tenant', async () => {
      const tenant = novoTenant()
      const membro = membroDeTeste(tenant)
      await banco.repositorios.equipe.criar(membro)
      await banco.repositorios.equipe.salvar({ ...membro, nome: 'Renomeado', folgas: [], atende: false })
      expect(await banco.repositorios.equipe.buscarPorId(tenant, membro._id.toHexString())).toMatchObject({ nome: 'Renomeado', folgas: [], atende: false })
    })
  })

  describe('clientes, estatísticas e push', () => {
    it('salva o cliente criando ou substituindo, com a data de confirmação e quem confirmou', async () => {
      const tenant = novoTenant()
      const confirmador = new ObjectId()
      const cliente: ClienteDoc = { _id: new ObjectId(), tenant, clienteId: 'nav-1', nome: 'Carlos', telefoneCifrado: 'cifrado', contatoConfirmadoEm: null, contatoConfirmadoPor: null, criadoEm: new Date('2026-11-01T10:00:00Z') }
      await banco.repositorios.clientes.salvar(cliente)
      const confirmado = { ...cliente, contatoConfirmadoEm: new Date('2026-11-02T10:00:00Z'), contatoConfirmadoPor: confirmador }
      await banco.repositorios.clientes.salvar(confirmado)
      expect(await banco.repositorios.clientes.listar(tenant)).toEqual([confirmado])
      expect(await banco.repositorios.clientes.listarPorClienteIds(tenant, ['nav-1', 'outro'])).toEqual([confirmado])
      expect(await banco.repositorios.clientes.listarPorClienteIds(tenant, [])).toEqual([])
      await banco.repositorios.clientes.remover(tenant, 'nav-1')
      expect(await banco.repositorios.clientes.buscarPorClienteId(tenant, 'nav-1')).toBeNull()
    })

    it('um mês fechado nunca é reescrito', async () => {
      const tenant = novoTenant()
      const servicoId = new ObjectId()
      const mes = (quantidade: number): EstatisticaMensalDoc => ({ _id: new ObjectId(), tenant, mes: '2026-10', servicos: [{ servicoId, nome: 'Corte', quantidade, receita: quantidade * 40 }], fechadoEm: new Date('2026-11-01T00:00:00Z') })
      const primeiro = mes(5)
      await banco.repositorios.estatisticas.fecharMeses([primeiro])
      await banco.repositorios.estatisticas.fecharMeses([mes(99)])
      await banco.repositorios.estatisticas.fecharMeses([])
      expect(await banco.repositorios.estatisticas.listarMensais(tenant)).toEqual([primeiro])
    })

    it('reinscrever o mesmo aparelho atualiza o dono sem duplicar', async () => {
      const tenant = novoTenant()
      const inscricao: InscricaoPushDoc = { _id: new ObjectId(), tenant, tipo: 'CLIENTE', donoId: 'nav-1', endpoint: 'https://push.exemplo/abc', chaveP256dh: 'p', chaveAuth: 'a', criadoEm: new Date('2026-11-01T10:00:00Z') }
      await banco.repositorios.inscricoesPush.salvar(inscricao)
      await banco.repositorios.inscricoesPush.salvar({ ...inscricao, _id: new ObjectId(), tipo: 'EQUIPE', donoId: 'membro-9' })
      expect(await banco.repositorios.inscricoesPush.listarDoDono(tenant, 'CLIENTE', 'nav-1')).toHaveLength(0)
      const equipe = await banco.repositorios.inscricoesPush.listarDoDono(tenant, 'EQUIPE', 'membro-9')
      expect(equipe).toHaveLength(1)
      expect(equipe[0]?._id).toEqual(inscricao._id)
      await banco.repositorios.inscricoesPush.remover(tenant, inscricao.endpoint)
      expect(await banco.repositorios.inscricoesPush.listarDoDono(tenant, 'EQUIPE', 'membro-9')).toHaveLength(0)
    })
  })
})
