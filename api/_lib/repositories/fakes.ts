import type { ObjectId } from '../models/objectId.ts'
import { STATUS_QUE_OCUPAM_AGENDA, type StatusAgendamento } from '../../../shared/contracts.ts'
import type { AgendamentoDoc, AssinaturaDoc, BarbeariaDoc, CategoriaDoc, ClienteDoc, ConfiguracaoDoc, EstatisticaMensalDoc, InscricaoPushDoc, MembroEquipeDoc, ServicoDoc } from '../models/documentos.ts'
import type {
  DadosDeCobrancaDoSistema,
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
import { fimDoAgendamento, inicioDoAgendamento, ocupacoesDosAgendamentos } from './ocupacoes.ts'

function substituirOuAdicionar<Documento extends { _id: { equals(outro: unknown): boolean }; tenant: string }>(lista: Documento[], novo: Documento): void {
  const posicao = lista.findIndex((item) => item.tenant === novo.tenant && item._id.equals(novo._id))
  if (posicao === -1) lista.push(novo)
  else lista[posicao] = novo
}

/** Repositórios em memória para os testes. Respeitam as mesmas regras de filtro por tenant dos do PostgreSQL. */

export class FakeRepositorioBarbearias implements RepositorioBarbearias {
  readonly itens: BarbeariaDoc[] = []

  async buscarAtiva(tenant: string): Promise<BarbeariaDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item.ativa) ?? null
  }

  async buscarAtivaPorDominio(dominio: string): Promise<BarbeariaDoc | null> {
    return this.itens.find((item) => item.ativa && item.dominios?.includes(dominio)) ?? null
  }

  async listarDaVitrine(): Promise<BarbeariaDoc[]> {
    return this.itens.filter((item) => item.ativa && item.naVitrine).sort((a, b) => a.nome.localeCompare(b.nome))
  }

  async criar(barbearia: BarbeariaDoc): Promise<void> {
    this.itens.push(barbearia)
  }

  async buscarPorAssinaturaDoMercadoPago(preapprovalId: string): Promise<BarbeariaDoc | null> {
    return this.itens.find((item) => item.assinatura?.mercadoPago?.preapprovalId === preapprovalId) ?? null
  }

  async gravarAssinatura(tenant: string, assinatura: AssinaturaDoc): Promise<boolean> {
    const barbearia = this.itens.find((item) => item.tenant === tenant)
    if (!barbearia) return false
    barbearia.assinatura = assinatura
    return true
  }

  async adicionarDominio(tenant: string, dominio: string): Promise<boolean> {
    const barbearia = this.itens.find((item) => item.tenant === tenant)
    if (!barbearia) return false
    barbearia.dominios = [...new Set([...(barbearia.dominios ?? []), dominio])]
    return true
  }

  async gravarChavesVapidSeAusentes(tenant: string, publica: string, privadaCifrada: string): Promise<boolean> {
    const barbearia = this.itens.find((item) => item.tenant === tenant)
    if (!barbearia || barbearia.vapidPublicKey) return false
    Object.assign(barbearia, { vapidPublicKey: publica, vapidPrivadaCifrada: privadaCifrada })
    return true
  }
}

export class FakeRepositorioConfiguracoes implements RepositorioConfiguracoes {
  readonly itens: ConfiguracaoDoc[] = []

  async buscar(tenant: string): Promise<ConfiguracaoDoc | null> {
    return this.itens.find((item) => item.tenant === tenant) ?? null
  }

  async criar(configuracao: ConfiguracaoDoc): Promise<void> {
    this.itens.push(configuracao)
  }

  async salvar(configuracao: ConfiguracaoDoc): Promise<void> {
    substituirOuAdicionar(this.itens, configuracao)
  }
}

export class FakeRepositorioCatalogo implements RepositorioCatalogo {
  readonly categorias: CategoriaDoc[] = []
  readonly servicos: ServicoDoc[] = []

  async listarCategoriasAtivas(tenant: string): Promise<CategoriaDoc[]> {
    return (await this.listarCategorias(tenant)).filter((item) => item.ativa)
  }

  async listarServicosAtivos(tenant: string): Promise<ServicoDoc[]> {
    return (await this.listarServicos(tenant)).filter((item) => item.ativo)
  }

  async listarCategorias(tenant: string): Promise<CategoriaDoc[]> {
    return this.categorias.filter((item) => item.tenant === tenant).sort((a, b) => a.ordem - b.ordem)
  }

  async listarServicos(tenant: string): Promise<ServicoDoc[]> {
    return this.servicos.filter((item) => item.tenant === tenant).sort((a, b) => a.ordem - b.ordem)
  }

  async buscarCategoria(tenant: string, id: string): Promise<CategoriaDoc | null> {
    return this.categorias.find((item) => item.tenant === tenant && item._id.toHexString() === id) ?? null
  }

  async buscarServico(tenant: string, id: string): Promise<ServicoDoc | null> {
    return this.servicos.find((item) => item.tenant === tenant && item._id.toHexString() === id) ?? null
  }

  async salvarCategoria(categoria: CategoriaDoc): Promise<void> {
    substituirOuAdicionar(this.categorias, categoria)
  }

  async salvarServico(servico: ServicoDoc): Promise<void> {
    substituirOuAdicionar(this.servicos, servico)
  }
}

export class FakeRepositorioEquipe implements RepositorioEquipe {
  readonly itens: MembroEquipeDoc[] = []

  async listarBarbeirosAtivos(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant && item.ativo && item.atende)
  }

  async listar(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant)
  }

  async buscarPorEmail(tenant: string, email: string): Promise<MembroEquipeDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item.email === email) ?? null
  }

  async buscarPorId(tenant: string, id: string): Promise<MembroEquipeDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item._id.toHexString() === id) ?? null
  }

  async vincularGoogle(tenant: string, id: string, googleSub: string): Promise<void> {
    const membro = await this.buscarPorId(tenant, id)
    if (membro) membro.googleSub = googleSub
  }

  async atualizarCorDoPainel(tenant: string, id: string, cor: string): Promise<void> {
    const membro = await this.buscarPorId(tenant, id)
    if (membro) membro.corDoPainel = cor
  }

  async registrarAceiteDosTermos(tenant: string, id: string, versao: string, em: Date): Promise<void> {
    const membro = await this.buscarPorId(tenant, id)
    if (membro) membro.termosAceitos = { versao, em }
  }

  async criar(membro: MembroEquipeDoc): Promise<void> {
    this.itens.push(membro)
  }

  async salvar(membro: MembroEquipeDoc): Promise<void> {
    substituirOuAdicionar(this.itens, membro)
  }
}

export class FakeRepositorioAgenda implements RepositorioAgenda {
  readonly itens: AgendamentoDoc[] = []

  async listarOcupacoes(tenant: string, de: Date, ate: Date): Promise<Ocupacao[]> {
    return ocupacoesDosAgendamentos(this.itens.filter((item) => item.tenant === tenant), de, ate)
  }

  async criarSeLivre(tenant: string, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<ResultadoDaCriacao> {
    const novo = montar(await this.listarOcupacoes(tenant, janela.de, janela.ate))
    if (!novo) return 'OCUPADO'
    if (await this.buscarPorCodigo(tenant, novo.codigo)) return 'CODIGO_REPETIDO'
    this.itens.push(novo)
    return 'CRIADO'
  }

  async substituirSeLivre(tenant: string, id: ObjectId, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<'ATUALIZADO' | 'OCUPADO'> {
    const atual = this.itens.find((item) => item.tenant === tenant && item._id.equals(id))
    const dosOutros = this.itens.filter((item) => item.tenant === tenant && item !== atual)
    const novo = montar(ocupacoesDosAgendamentos(dosOutros, janela.de, janela.ate))
    if (!novo || !atual) return 'OCUPADO'
    Object.assign(atual, { blocos: novo.blocos, duracaoMin: novo.duracaoMin, preco: novo.preco })
    return 'ATUALIZADO'
  }

  async buscarPorCodigo(tenant: string, codigo: string): Promise<AgendamentoDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item.codigo === codigo) ?? null
  }

  async listarNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
    const noPeriodo = this.itens.filter((item) => item.tenant === tenant && item.blocos.some((bloco) => bloco.inicio < ate && bloco.fim > de))
    return noPeriodo.sort((a, b) => (a.blocos[0]?.inicio.getTime() ?? 0) - (b.blocos[0]?.inicio.getTime() ?? 0))
  }

  async listarConcluidosNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
    return (await this.listarNoPeriodo(tenant, de, ate)).filter((item) => item.status === 'COMPLETED')
  }

  async listarInicioDasPendencias(tenant: string, aPartirDe: Date): Promise<Date[]> {
    const pendentes = this.itens.filter((item) => item.tenant === tenant && item.status === 'PENDING_APPROVAL' && fimDoAgendamento(item) > aPartirDe)
    return pendentes.map(inicioDoAgendamento)
  }

  async listarDoCliente(tenant: string, clienteId: string): Promise<AgendamentoDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant && item.clienteId === clienteId).sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime())
  }

  async listarDoClienteDesde(tenant: string, clienteId: string, desde: Date): Promise<AgendamentoDoc[]> {
    const doCliente = this.itens.filter((item) => item.tenant === tenant && item.clienteId === clienteId && inicioDoAgendamento(item) >= desde)
    return doCliente.sort((a, b) => inicioDoAgendamento(b).getTime() - inicioDoAgendamento(a).getTime())
  }

  async contarDoClientePorStatus(tenant: string, clienteId: string): Promise<Partial<Record<StatusAgendamento, number>>> {
    const contagem: Partial<Record<StatusAgendamento, number>> = {}
    for (const item of this.itens) if (item.tenant === tenant && item.clienteId === clienteId) contagem[item.status] = (contagem[item.status] ?? 0) + 1
    return contagem
  }

  async atualizarStatus(tenant: string, id: ObjectId, de: readonly StatusAgendamento[], para: StatusAgendamento): Promise<boolean> {
    const item = this.itens.find((candidato) => candidato.tenant === tenant && candidato._id.equals(id))
    if (!item || !de.includes(item.status)) return false
    item.status = para
    return true
  }

  async removerBloqueio(tenant: string, id: ObjectId): Promise<boolean> {
    const indice = this.itens.findIndex((item) => item.tenant === tenant && item._id.equals(id) && item.bloqueio === true)
    if (indice < 0) return false
    this.itens.splice(indice, 1)
    return true
  }

  async contarAtivosDoCliente(tenant: string, clienteId: string, aPartirDe: Date): Promise<number> {
    const ativos = this.itens.filter((item) => item.tenant === tenant && item.clienteId === clienteId && STATUS_QUE_OCUPAM_AGENDA.includes(item.status))
    return ativos.filter((item) => fimDoAgendamento(item) > aPartirDe).length
  }

  async transferirDoCliente(tenant: string, de: string, para: string): Promise<void> {
    for (const item of this.itens) if (item.tenant === tenant && item.clienteId === de) item.clienteId = para
  }
}

export class FakeRepositorioClientes implements RepositorioClientes {
  readonly itens: ClienteDoc[] = []

  async listar(tenant: string): Promise<ClienteDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant)
  }

  private doTenantComNome(tenant: string, busca: string): ClienteDoc[] {
    const termo = busca.toLowerCase()
    return this.itens.filter((item) => item.tenant === tenant && item.nome.toLowerCase().includes(termo))
  }

  async listarPagina(tenant: string, busca: string, limite: number, deslocamento: number): Promise<ClienteDoc[]> {
    const ordenados = this.doTenantComNome(tenant, busca).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    return ordenados.slice(deslocamento, deslocamento + limite)
  }

  async contar(tenant: string, busca: string): Promise<number> {
    return this.doTenantComNome(tenant, busca).length
  }

  async listarPorTelefone(tenant: string, telefoneHash: string): Promise<ClienteDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant && (item.telefoneHash === undefined || item.telefoneHash === telefoneHash))
  }

  async buscarPorClienteId(tenant: string, clienteId: string): Promise<ClienteDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item.clienteId === clienteId) ?? null
  }

  async buscarPorGoogleSub(tenant: string, googleSub: string): Promise<ClienteDoc | null> {
    return this.itens.find((item) => item.tenant === tenant && item.googleSub === googleSub) ?? null
  }

  async listarPorClienteIds(tenant: string, clienteIds: readonly string[]): Promise<ClienteDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant && clienteIds.includes(item.clienteId))
  }

  async salvar(cliente: ClienteDoc): Promise<void> {
    const posicao = this.itens.findIndex((item) => item.tenant === cliente.tenant && item.clienteId === cliente.clienteId)
    if (posicao === -1) this.itens.push(cliente)
    else this.itens[posicao] = cliente
  }

  async remover(tenant: string, clienteId: string): Promise<void> {
    const posicao = this.itens.findIndex((item) => item.tenant === tenant && item.clienteId === clienteId)
    if (posicao !== -1) this.itens.splice(posicao, 1)
  }
}

export class FakeRepositorioEstatisticas implements RepositorioEstatisticas {
  readonly itens: EstatisticaMensalDoc[] = []

  async listarMensais(tenant: string): Promise<EstatisticaMensalDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant).sort((a, b) => a.mes.localeCompare(b.mes))
  }

  async fecharMeses(meses: readonly EstatisticaMensalDoc[]): Promise<void> {
    for (const mes of meses) if (!this.itens.some((item) => item.tenant === mes.tenant && item.mes === mes.mes)) this.itens.push(mes)
  }
}

export class FakeRepositorioInscricoesPush implements RepositorioInscricoesPush {
  readonly itens: InscricaoPushDoc[] = []

  async salvar(inscricao: InscricaoPushDoc): Promise<void> {
    const posicao = this.itens.findIndex((item) => item.tenant === inscricao.tenant && item.endpoint === inscricao.endpoint)
    const existente = this.itens[posicao]
    if (existente) this.itens[posicao] = { ...inscricao, _id: existente._id }
    else this.itens.push(inscricao)
  }

  async listarDoDono(tenant: string, tipo: InscricaoPushDoc['tipo'], donoId: string): Promise<InscricaoPushDoc[]> {
    return this.itens.filter((item) => item.tenant === tenant && item.tipo === tipo && item.donoId === donoId)
  }

  async remover(tenant: string, endpoint: string): Promise<void> {
    const posicao = this.itens.findIndex((item) => item.tenant === tenant && item.endpoint === endpoint)
    if (posicao !== -1) this.itens.splice(posicao, 1)
  }
}

export class FakeRepositorioSistema implements RepositorioSistema {
  valoresPadrao: DadosDeCobrancaDoSistema['valoresPadrao'] = {}
  whatsappDoEniv = ''

  async lerCobranca(): Promise<DadosDeCobrancaDoSistema> {
    return { valoresPadrao: this.valoresPadrao }
  }

  async lerWhatsappDoEniv(): Promise<string> {
    return this.whatsappDoEniv
  }
}

export class FakeRepositorios implements Repositorios {
  readonly barbearias = new FakeRepositorioBarbearias()
  readonly configuracoes = new FakeRepositorioConfiguracoes()
  readonly catalogo = new FakeRepositorioCatalogo()
  readonly equipe = new FakeRepositorioEquipe()
  readonly agenda = new FakeRepositorioAgenda()
  readonly clientes = new FakeRepositorioClientes()
  readonly estatisticas = new FakeRepositorioEstatisticas()
  readonly inscricoesPush = new FakeRepositorioInscricoesPush()
  readonly sistema = new FakeRepositorioSistema()
}
