import { MongoServerError, ObjectId, type Db, type Filter } from 'mongodb'
import { STATUS_QUE_OCUPAM_AGENDA, type StatusAgendamento } from '../../../shared/contracts.ts'
import type { AgendamentoDoc, BarbeariaDoc, CategoriaDoc, ClienteDoc, ConfiguracaoDoc, EstatisticaMensalDoc, InscricaoPushDoc, MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import type {
  JanelaDaAgenda,
  Ocupacao,
  RepositorioAgenda,
  RepositorioBarbearias,
  RepositorioCatalogo,
  RepositorioClientes,
  RepositorioConfiguracoes,
  RepositorioEquipe,
  RepositorioEstatisticas,
  RepositorioInscricoesPush,
  RepositorioSistema,
  Repositorios,
  ResultadoDaCriacao,
} from './contratos.ts'
import { ocupacoesDosAgendamentos } from './ocupacoes.ts'

/** Toda consulta passa por aqui e filtra por `tenant` (GUIDELINES.md, 6). */

class MongoRepositorioBarbearias implements RepositorioBarbearias {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  buscarAtiva(tenant: string): Promise<BarbeariaDoc | null> {
    return this.db.collection<BarbeariaDoc>('barbearias').findOne({ tenant, ativa: true })
  }

  buscarAtivaPorDominio(dominio: string): Promise<BarbeariaDoc | null> {
    return this.db.collection<BarbeariaDoc>('barbearias').findOne({ dominios: dominio, ativa: true })
  }

  async criar(barbearia: BarbeariaDoc): Promise<void> {
    await this.db.collection<BarbeariaDoc>('barbearias').insertOne(barbearia)
  }

  async adicionarDominio(tenant: string, dominio: string): Promise<boolean> {
    const resultado = await this.db.collection<BarbeariaDoc>('barbearias').updateOne({ tenant }, { $addToSet: { dominios: dominio } })
    return resultado.matchedCount === 1
  }

  async solicitarPlano(tenant: string, funcionarios: number, em: Date): Promise<boolean> {
    const resultado = await this.db.collection<BarbeariaDoc>('barbearias').updateOne({ tenant }, { $set: { solicitacaoDePlano: { funcionarios, em } } })
    return resultado.matchedCount === 1
  }

  async cancelarSolicitacaoDePlano(tenant: string): Promise<boolean> {
    const resultado = await this.db.collection<BarbeariaDoc>('barbearias').updateOne({ tenant }, { $unset: { solicitacaoDePlano: '' } })
    return resultado.matchedCount === 1
  }

  async gravarChavesVapidSeAusentes(tenant: string, publica: string, privadaCifrada: string): Promise<boolean> {
    const filtro = { tenant, vapidPublicKey: { $exists: false } }
    const resultado = await this.db.collection<BarbeariaDoc>('barbearias').updateOne(filtro, { $set: { vapidPublicKey: publica, vapidPrivadaCifrada: privadaCifrada } })
    return resultado.modifiedCount === 1
  }
}

/** Lê os documentos `sistema/pix` e `sistema/valores` que o agenda-ai-painel grava; sem eles, chave vazia e valores padrão. */
class MongoRepositorioSistema implements RepositorioSistema {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  async lerCobranca() {
    const colecao = this.db.collection<{ _id: string; chave?: string; adminCentavos?: number; funcionarioCentavos?: number }>('sistema')
    const [pix, valores] = await Promise.all([colecao.findOne({ _id: 'pix' }), colecao.findOne({ _id: 'valores' })])
    return {
      chavePix: typeof pix?.chave === 'string' ? pix.chave : '',
      valoresPadrao: { adminCentavos: valores?.adminCentavos, funcionarioCentavos: valores?.funcionarioCentavos },
    }
  }
}

class MongoRepositorioConfiguracoes implements RepositorioConfiguracoes {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  buscar(tenant: string): Promise<ConfiguracaoDoc | null> {
    return this.db.collection<ConfiguracaoDoc>('configuracoes').findOne({ tenant })
  }

  async criar(configuracao: ConfiguracaoDoc): Promise<void> {
    await this.db.collection<ConfiguracaoDoc>('configuracoes').insertOne(configuracao)
  }

  async salvar(configuracao: ConfiguracaoDoc): Promise<void> {
    await this.db.collection<ConfiguracaoDoc>('configuracoes').replaceOne({ tenant: configuracao.tenant, _id: configuracao._id }, configuracao)
  }
}

class MongoRepositorioCatalogo implements RepositorioCatalogo {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  listarCategoriasAtivas(tenant: string): Promise<CategoriaDoc[]> {
    return this.db.collection<CategoriaDoc>('categorias').find({ tenant, ativa: true }).sort({ ordem: 1, nome: 1 }).toArray()
  }

  listarServicosAtivos(tenant: string): Promise<ServicoDoc[]> {
    return this.db.collection<ServicoDoc>('servicos').find({ tenant, ativo: true }).sort({ ordem: 1, nome: 1 }).toArray()
  }

  listarCategorias(tenant: string): Promise<CategoriaDoc[]> {
    return this.db.collection<CategoriaDoc>('categorias').find({ tenant }).sort({ ordem: 1, nome: 1 }).toArray()
  }

  listarServicos(tenant: string): Promise<ServicoDoc[]> {
    return this.db.collection<ServicoDoc>('servicos').find({ tenant }).sort({ ordem: 1, nome: 1 }).toArray()
  }

  buscarCategoria(tenant: string, id: string): Promise<CategoriaDoc | null> {
    if (!ObjectId.isValid(id)) return Promise.resolve(null)
    return this.db.collection<CategoriaDoc>('categorias').findOne({ tenant, _id: new ObjectId(id) })
  }

  buscarServico(tenant: string, id: string): Promise<ServicoDoc | null> {
    if (!ObjectId.isValid(id)) return Promise.resolve(null)
    return this.db.collection<ServicoDoc>('servicos').findOne({ tenant, _id: new ObjectId(id) })
  }

  async salvarCategoria(categoria: CategoriaDoc): Promise<void> {
    await this.db.collection<CategoriaDoc>('categorias').replaceOne({ tenant: categoria.tenant, _id: categoria._id }, categoria, { upsert: true })
  }

  async salvarServico(servico: ServicoDoc): Promise<void> {
    await this.db.collection<ServicoDoc>('servicos').replaceOne({ tenant: servico.tenant, _id: servico._id }, servico, { upsert: true })
  }
}

class MongoRepositorioEquipe implements RepositorioEquipe {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  listarBarbeirosAtivos(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.db.collection<MembroEquipeDoc>('equipe').find({ tenant, ativo: true, atende: true }).sort({ nome: 1 }).toArray()
  }

  listar(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.db.collection<MembroEquipeDoc>('equipe').find({ tenant }).sort({ nome: 1 }).toArray()
  }

  buscarPorEmail(tenant: string, email: string): Promise<MembroEquipeDoc | null> {
    return this.db.collection<MembroEquipeDoc>('equipe').findOne({ tenant, email })
  }

  buscarPorId(tenant: string, id: string): Promise<MembroEquipeDoc | null> {
    if (!ObjectId.isValid(id)) return Promise.resolve(null)
    return this.db.collection<MembroEquipeDoc>('equipe').findOne({ tenant, _id: new ObjectId(id) })
  }

  async atualizarSenha(tenant: string, id: string, senhaHash: string): Promise<void> {
    await this.db.collection<MembroEquipeDoc>('equipe').updateOne({ tenant, _id: new ObjectId(id) }, { $set: { senhaHash } })
  }

  async atualizarCorDoPainel(tenant: string, id: string, cor: string): Promise<void> {
    await this.db.collection<MembroEquipeDoc>('equipe').updateOne({ tenant, _id: new ObjectId(id) }, { $set: { corDoPainel: cor } })
  }

  async criar(membro: MembroEquipeDoc): Promise<void> {
    await this.db.collection<MembroEquipeDoc>('equipe').insertOne(membro)
  }

  async salvar(membro: MembroEquipeDoc): Promise<void> {
    await this.db.collection<MembroEquipeDoc>('equipe').replaceOne({ tenant: membro.tenant, _id: membro._id }, membro)
  }
}

function filtroDeOcupacoes(tenant: string, de: Date, ate: Date): Filter<AgendamentoDoc> {
  return {
    tenant,
    status: { $in: [...STATUS_QUE_OCUPAM_AGENDA] },
    blocos: { $elemMatch: { inicio: { $lt: ate }, fim: { $gt: de } } },
  }
}

const CODIGO_DE_CHAVE_DUPLICADA = 11000

function foiChaveDuplicada(erro: unknown): boolean {
  return erro instanceof MongoServerError && erro.code === CODIGO_DE_CHAVE_DUPLICADA
}

class MongoRepositorioAgenda implements RepositorioAgenda {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  async listarOcupacoes(tenant: string, de: Date, ate: Date): Promise<Ocupacao[]> {
    return ocupacoesDosAgendamentos(await this.db.collection<AgendamentoDoc>('agendamentos').find(filtroDeOcupacoes(tenant, de, ate)).toArray(), de, ate)
  }

  /**
   * A escrita na trava do tenant força conflito entre transações simultâneas (o Mongo isola por snapshot e,
   * sem isso, dois pedidos leriam o horário livre e inseriam os dois). A perdedora é repetida pelo driver
   * e, na repetição, já enxerga o agendamento da vencedora. Chave duplicada (código curto, ou a primeira
   * criação da trava em corrida) vira `CODIGO_REPETIDO`: o service sorteia outro código e tenta de novo.
   */
  async criarSeLivre(tenant: string, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<ResultadoDaCriacao> {
    const sessao = this.db.client.startSession()
    let resultado: ResultadoDaCriacao = 'OCUPADO'
    try {
      await sessao.withTransaction(async () => {
        await this.db.collection('travasAgenda').updateOne({ tenant }, { $inc: { versao: 1 } }, { upsert: true, session: sessao })
        const atuais = await this.db.collection<AgendamentoDoc>('agendamentos').find(filtroDeOcupacoes(tenant, janela.de, janela.ate), { session: sessao }).toArray()
        const novo = montar(ocupacoesDosAgendamentos(atuais, janela.de, janela.ate))
        resultado = novo ? 'CRIADO' : 'OCUPADO'
        if (novo) await this.db.collection<AgendamentoDoc>('agendamentos').insertOne(novo, { session: sessao })
      })
      return resultado
    } catch (erro) {
      if (foiChaveDuplicada(erro)) return 'CODIGO_REPETIDO'
      throw erro
    } finally {
      await sessao.endSession()
    }
  }

  buscarPorCodigo(tenant: string, codigo: string): Promise<AgendamentoDoc | null> {
    return this.db.collection<AgendamentoDoc>('agendamentos').findOne({ tenant, codigo })
  }

  async listarNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
    const filtro: Filter<AgendamentoDoc> = { tenant, blocos: { $elemMatch: { inicio: { $lt: ate }, fim: { $gt: de } } } }
    return this.db.collection<AgendamentoDoc>('agendamentos').find(filtro).sort({ 'blocos.inicio': 1 }).toArray()
  }

  listarAtivosAPartirDe(tenant: string, aPartirDe: Date): Promise<AgendamentoDoc[]> {
    const filtro: Filter<AgendamentoDoc> = { tenant, status: { $in: [...STATUS_QUE_OCUPAM_AGENDA] }, 'blocos.fim': { $gt: aPartirDe } }
    return this.db.collection<AgendamentoDoc>('agendamentos').find(filtro).toArray()
  }

  async cancelarSemContatoCriadosAntes(tenant: string, limite: Date): Promise<number> {
    const filtro: Filter<AgendamentoDoc> = { tenant, status: 'AWAITING_CONTACT', criadoEm: { $lt: limite } }
    const resultado = await this.db.collection<AgendamentoDoc>('agendamentos').updateMany(filtro, { $set: { status: 'CANCELLED' } })
    return resultado.modifiedCount
  }

  listarDoCliente(tenant: string, clienteId: string): Promise<AgendamentoDoc[]> {
    return this.db.collection<AgendamentoDoc>('agendamentos').find({ tenant, clienteId }).sort({ criadoEm: -1 }).toArray()
  }

  async atualizarStatus(tenant: string, id: ObjectId, de: readonly StatusAgendamento[], para: StatusAgendamento): Promise<boolean> {
    const resultado = await this.db.collection<AgendamentoDoc>('agendamentos').updateOne({ tenant, _id: id, status: { $in: [...de] } }, { $set: { status: para } })
    return resultado.matchedCount > 0
  }

  contarAtivosDoCliente(tenant: string, clienteId: string, aPartirDe: Date): Promise<number> {
    const filtro = { tenant, clienteId, status: { $in: [...STATUS_QUE_OCUPAM_AGENDA] }, 'blocos.fim': { $gt: aPartirDe } }
    return this.db.collection<AgendamentoDoc>('agendamentos').countDocuments(filtro)
  }

  async transferirDoCliente(tenant: string, de: string, para: string): Promise<void> {
    await this.db.collection<AgendamentoDoc>('agendamentos').updateMany({ tenant, clienteId: de }, { $set: { clienteId: para } })
  }
}

class MongoRepositorioClientes implements RepositorioClientes {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  listar(tenant: string): Promise<ClienteDoc[]> {
    return this.db.collection<ClienteDoc>('clientes').find({ tenant }).toArray()
  }

  buscarPorClienteId(tenant: string, clienteId: string): Promise<ClienteDoc | null> {
    return this.db.collection<ClienteDoc>('clientes').findOne({ tenant, clienteId })
  }

  listarPorClienteIds(tenant: string, clienteIds: readonly string[]): Promise<ClienteDoc[]> {
    return this.db.collection<ClienteDoc>('clientes').find({ tenant, clienteId: { $in: [...clienteIds] } }).toArray()
  }

  async salvar(cliente: ClienteDoc): Promise<void> {
    await this.db.collection<ClienteDoc>('clientes').replaceOne({ tenant: cliente.tenant, clienteId: cliente.clienteId }, cliente, { upsert: true })
  }

  async remover(tenant: string, clienteId: string): Promise<void> {
    await this.db.collection<ClienteDoc>('clientes').deleteOne({ tenant, clienteId })
  }
}

class MongoRepositorioEstatisticas implements RepositorioEstatisticas {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  listarMensais(tenant: string): Promise<EstatisticaMensalDoc[]> {
    return this.db.collection<EstatisticaMensalDoc>('estatisticasMensais').find({ tenant }).sort({ mes: 1 }).toArray()
  }

  /** `$setOnInsert` com upsert: dois pedidos fechando o mesmo mês ao mesmo tempo não duplicam nem sobrescrevem. */
  async fecharMeses(meses: readonly EstatisticaMensalDoc[]): Promise<void> {
    if (meses.length === 0) return
    const operacoes = meses.map((mes) => ({ updateOne: { filter: { tenant: mes.tenant, mes: mes.mes }, update: { $setOnInsert: mes }, upsert: true } }))
    await this.db.collection<EstatisticaMensalDoc>('estatisticasMensais').bulkWrite(operacoes, { ordered: false })
  }
}

class MongoRepositorioInscricoesPush implements RepositorioInscricoesPush {
  private readonly db: Db
  constructor(db: Db) {
    this.db = db
  }

  async salvar(inscricao: InscricaoPushDoc): Promise<void> {
    const { _id, ...campos } = inscricao
    await this.db.collection<InscricaoPushDoc>('inscricoesPush').updateOne({ tenant: inscricao.tenant, endpoint: inscricao.endpoint }, { $set: campos, $setOnInsert: { _id } }, { upsert: true })
  }

  listarDoDono(tenant: string, tipo: InscricaoPushDoc['tipo'], donoId: string): Promise<InscricaoPushDoc[]> {
    return this.db.collection<InscricaoPushDoc>('inscricoesPush').find({ tenant, tipo, donoId }).toArray()
  }

  async remover(tenant: string, endpoint: string): Promise<void> {
    await this.db.collection<InscricaoPushDoc>('inscricoesPush').deleteOne({ tenant, endpoint })
  }
}

export function criarRepositoriosMongo(db: Db): Repositorios {
  return {
    barbearias: new MongoRepositorioBarbearias(db),
    configuracoes: new MongoRepositorioConfiguracoes(db),
    catalogo: new MongoRepositorioCatalogo(db),
    equipe: new MongoRepositorioEquipe(db),
    agenda: new MongoRepositorioAgenda(db),
    clientes: new MongoRepositorioClientes(db),
    estatisticas: new MongoRepositorioEstatisticas(db),
    inscricoesPush: new MongoRepositorioInscricoesPush(db),
    sistema: new MongoRepositorioSistema(db),
  }
}
