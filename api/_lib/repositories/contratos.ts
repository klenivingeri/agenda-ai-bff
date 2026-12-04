import type { ObjectId } from '../models/objectId.ts'
import type { ValoresDaAssinatura } from '../../../shared/assinatura.ts'
import type { StatusAgendamento } from '../../../shared/contracts.ts'
import type {
  AgendamentoDoc,
  AssinaturaDoc,
  BarbeariaDoc,
  CategoriaDoc,
  ClienteDoc,
  ConfiguracaoDoc,
  EstatisticaMensalDoc,
  InscricaoPushDoc,
  MembroEquipeDoc,
  ServicoDoc,
} from '../models/documentos.ts'

/**
 * Interfaces dos repositórios. Services dependem destas interfaces, não do driver do banco,
 * para os testes usarem as classes fake de `repositories/fakes.ts`.
 */

export interface RepositorioBarbearias {
  buscarAtiva(tenant: string): Promise<BarbeariaDoc | null>
  /** Barbearia ativa que lista este host em `dominios` (já em minúsculas e sem porta). */
  buscarAtivaPorDominio(dominio: string): Promise<BarbeariaDoc | null>
  /** Barbearias ativas que o dono pôs na vitrine do Eniv, em ordem de nome. */
  listarDaVitrine(): Promise<BarbeariaDoc[]>
  criar(barbearia: BarbeariaDoc): Promise<void>
  /** Acrescenta um host à barbearia. Devolve `false` se o tenant não existe. */
  adicionarDominio(tenant: string, dominio: string): Promise<boolean>
  /** Barbearia cuja assinatura é esta do Mercado Pago (o webhook só traz o id dela). */
  buscarPorAssinaturaDoMercadoPago(preapprovalId: string): Promise<BarbeariaDoc | null>
  /** Substitui a assinatura da barbearia. Devolve `false` se o tenant não existe. */
  gravarAssinatura(tenant: string, assinatura: AssinaturaDoc): Promise<boolean>
  /** Grava o par VAPID só se a barbearia ainda não tem um (trocar a chave pública invalida as inscrições de push). Devolve `false` se já tinha ou não existe. */
  gravarChavesVapidSeAusentes(tenant: string, publica: string, privadaCifrada: string): Promise<boolean>
}

/** O que vale para todas as barbearias e o dono do sistema grava no `agenda-ai-painel` (tabela `sistema`). Só leitura aqui. */
export interface DadosDeCobrancaDoSistema {
  /** Valores padrão (centavos); o que faltar vale `VALORES_PADRAO`. */
  valoresPadrao: Partial<ValoresDaAssinatura>
}

export interface RepositorioSistema {
  lerCobranca(): Promise<DadosDeCobrancaDoSistema>
  /** WhatsApp do Eniv para pedir orçamento (só dígitos, com 55); vazio até o dono cadastrar no painel dele. */
  lerWhatsappDoEniv(): Promise<string>
}

export interface RepositorioConfiguracoes {
  buscar(tenant: string): Promise<ConfiguracaoDoc | null>
  criar(configuracao: ConfiguracaoDoc): Promise<void>
  /** Substitui pelo _id (dentro do tenant). */
  salvar(configuracao: ConfiguracaoDoc): Promise<void>
}

export interface RepositorioCatalogo {
  listarCategoriasAtivas(tenant: string): Promise<CategoriaDoc[]>
  listarServicosAtivos(tenant: string): Promise<ServicoDoc[]>
  /** Painel: inclui as inativas. */
  listarCategorias(tenant: string): Promise<CategoriaDoc[]>
  listarServicos(tenant: string): Promise<ServicoDoc[]>
  buscarCategoria(tenant: string, id: string): Promise<CategoriaDoc | null>
  buscarServico(tenant: string, id: string): Promise<ServicoDoc | null>
  /** Cria ou substitui pelo _id (dentro do tenant). */
  salvarCategoria(categoria: CategoriaDoc): Promise<void>
  salvarServico(servico: ServicoDoc): Promise<void>
}

export interface RepositorioEquipe {
  listarBarbeirosAtivos(tenant: string): Promise<MembroEquipeDoc[]>
  /** Painel: todos, ativos ou não. */
  listar(tenant: string): Promise<MembroEquipeDoc[]>
  buscarPorEmail(tenant: string, email: string): Promise<MembroEquipeDoc | null>
  buscarPorId(tenant: string, id: string): Promise<MembroEquipeDoc | null>
  /** Grava o `sub` da conta Google no primeiro login do membro. */
  vincularGoogle(tenant: string, id: string, googleSub: string): Promise<void>
  atualizarCorDoPainel(tenant: string, id: string, cor: string): Promise<void>
  /** Grava o aceite dos Termos de uso: a versão e o instante. */
  registrarAceiteDosTermos(tenant: string, id: string, versao: string, em: Date): Promise<void>
  criar(membro: MembroEquipeDoc): Promise<void>
  /** Substitui pelo _id (dentro do tenant). */
  salvar(membro: MembroEquipeDoc): Promise<void>
}


/** Faixa ocupada na agenda por um agendamento ativo. `barbeiroId` nulo: ainda sem barbeiro. */
export interface Ocupacao {
  barbeiroId: string | null
  inicio: Date
  fim: Date
}

/** Trecho da agenda que a decisão de agendar precisa enxergar (o dia inteiro do início escolhido). */
export interface JanelaDaAgenda {
  de: Date
  ate: Date
}

/** `OCUPADO`: o horário já não cabe. `CODIGO_REPETIDO`: o código curto sorteado já existe; quem chamou sorteia outro. */
export type ResultadoDaCriacao = 'CRIADO' | 'OCUPADO' | 'CODIGO_REPETIDO'

export interface RepositorioAgenda {
  /** Faixas de agendamentos ativos (`STATUS_QUE_OCUPAM_AGENDA`) que tocam `[de, ate)`. */
  listarOcupacoes(tenant: string, de: Date, ate: Date): Promise<Ocupacao[]>
  /**
   * Cria o agendamento só se ele ainda cabe. `montar` recebe as ocupações **atuais** da janela e devolve o
   * documento (com o barbeiro já escolhido) ou `null` se não cabe mais. No PostgreSQL roda numa transação com
   * a trava de aviso (advisory lock) do tenant, para dois pedidos simultâneos não levarem o mesmo horário.
   */
  criarSeLivre(tenant: string, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<ResultadoDaCriacao>
  /**
   * Troca blocos, duração e preço de um agendamento (mesma trava e transação do `criarSeLivre`) só se o novo horário cabe,
   * sem contar o próprio agendamento. `montar` recebe as ocupações atuais dos outros e devolve o documento novo ou `null`.
   */
  substituirSeLivre(tenant: string, id: ObjectId, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<'ATUALIZADO' | 'OCUPADO'>
  buscarPorCodigo(tenant: string, codigo: string): Promise<AgendamentoDoc | null>
  /** Painel: todos os status, dos que têm algum bloco tocando `[de, ate)`, em ordem de início. */
  listarNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]>
  /** Estatísticas: só os concluídos (`COMPLETED`) com algum bloco tocando `[de, ate)`, em ordem de início. Os outros status não entram em nenhum número. */
  listarConcluidosNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]>
  /** Instante de início de cada agendamento que espera o "Aceitar" da equipe (`PENDING_APPROVAL`) e termina depois de `aPartirDe`, de qualquer cliente. Base do contador de pendências. */
  listarInicioDasPendencias(tenant: string, aPartirDe: Date): Promise<Date[]>
  /** Do mais recente para o mais antigo. */
  listarDoCliente(tenant: string, clienteId: string): Promise<AgendamentoDoc[]>
  /** Os que começam em `desde` ou depois, de qualquer status, do mais recente para o mais antigo. */
  listarDoClienteDesde(tenant: string, clienteId: string, desde: Date): Promise<AgendamentoDoc[]>
  /** Quantos agendamentos o cliente tem em cada status (só aparecem os status que existem). */
  contarDoClientePorStatus(tenant: string, clienteId: string): Promise<Partial<Record<StatusAgendamento, number>>>
  /** Troca o status só se o atual está em `de` (evita sobrescrever uma mudança concorrente). Devolve se trocou. */
  atualizarStatus(tenant: string, id: ObjectId, de: readonly StatusAgendamento[], para: StatusAgendamento): Promise<boolean>
  /** Passa todos os agendamentos de um ID de cliente para outro (o ID do navegador vira o e-mail da conta). */
  transferirDoCliente(tenant: string, de: string, para: string): Promise<void>
  /** Apaga um bloqueio de horário (agendamento com `bloqueio`); atendimento de cliente não é apagado. Devolve se apagou. */
  removerBloqueio(tenant: string, id: ObjectId): Promise<boolean>
  /** Agendamentos que ainda ocupam a agenda e terminam depois de `aPartirDe`. Base do limite por cliente. */
  contarAtivosDoCliente(tenant: string, clienteId: string, aPartirDe: Date): Promise<number>
}

export interface RepositorioClientes {
  /** Todos os clientes do tenant. Só para quem precisa deles todos (busca por telefone); o resto usa `listarPagina` ou `listarPorTelefone`. */
  listar(tenant: string): Promise<ClienteDoc[]>
  /** Uma página de clientes em ordem alfabética (português), os que têm `busca` no nome (sem diferenciar caixa); `busca` vazia traz todos. */
  listarPagina(tenant: string, busca: string, limite: number, deslocamento: number): Promise<ClienteDoc[]>
  /** Quantos clientes `listarPagina` alcança com esta `busca`. */
  contar(tenant: string, busca: string): Promise<number>
  /** Candidatos a ter este telefone: os de `telefoneHash` igual e os sem índice (ainda não preenchido). Quem chama confere o telefone decifrado. */
  listarPorTelefone(tenant: string, telefoneHash: string): Promise<ClienteDoc[]>
  buscarPorClienteId(tenant: string, clienteId: string): Promise<ClienteDoc | null>
  buscarPorGoogleSub(tenant: string, googleSub: string): Promise<ClienteDoc | null>
  listarPorClienteIds(tenant: string, clienteIds: readonly string[]): Promise<ClienteDoc[]>
  /** Cria ou substitui pelo `clienteId` (dentro do tenant). */
  salvar(cliente: ClienteDoc): Promise<void>
  remover(tenant: string, clienteId: string): Promise<void>
}

export interface RepositorioEstatisticas {
  /** Resumos dos meses já fechados, do mais antigo ao mais novo. */
  listarMensais(tenant: string): Promise<EstatisticaMensalDoc[]>
  /** Grava só os meses que ainda não existem: um mês fechado nunca é reescrito (o bruto dele pode já ter sido apagado). */
  fecharMeses(meses: readonly EstatisticaMensalDoc[]): Promise<void>
}

export interface RepositorioInscricoesPush {
  /** Cria ou atualiza pelo `endpoint` (dentro do tenant): o mesmo aparelho que troca de dono não duplica. */
  salvar(inscricao: InscricaoPushDoc): Promise<void>
  listarDoDono(tenant: string, tipo: InscricaoPushDoc['tipo'], donoId: string): Promise<InscricaoPushDoc[]>
  /** Aparelho que o serviço de push recusou (`410 Gone`) ou que o usuário desligou. */
  remover(tenant: string, endpoint: string): Promise<void>
}

export interface Repositorios {
  barbearias: RepositorioBarbearias
  configuracoes: RepositorioConfiguracoes
  catalogo: RepositorioCatalogo
  equipe: RepositorioEquipe
  agenda: RepositorioAgenda
  clientes: RepositorioClientes
  estatisticas: RepositorioEstatisticas
  inscricoesPush: RepositorioInscricoesPush
  sistema: RepositorioSistema
}
