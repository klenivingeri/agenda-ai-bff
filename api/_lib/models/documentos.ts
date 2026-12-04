import type { ObjectId } from './objectId.ts'
import type {
  AparenciaDto,
  FuncionamentoDiaDto,
  GradeMinutos,
  HorarioSemanalDto,
  ModoAgenda,
  ModoConfirmacao,
  OpcaoPerguntaDto,
  Papel,
  StatusAgendamento,
  TipoAviso,
} from '../../../shared/contracts.ts'
import type { PeriodoDaAssinatura, ValoresDaAssinatura } from '../../../shared/assinatura.ts'

/** Registros como os services os enxergam. Toda tabela tem `tenant`, e toda consulta o filtra (GUIDELINES.md, 6). */

export interface BarbeariaDoc {
  _id: ObjectId
  tenant: string
  nome: string
  ativa: boolean
  criadoEm: Date
  /** Hosts que abrem esta barbearia (ex.: `casa.eniv.com.br`, `casa.com.br`), em minúsculas e sem porta. Ausente em registros antigos. */
  dominios?: string[]
  /** ID do cliente OAuth do Google desta barbearia. Ausente: vale o `GOOGLE_CLIENT_ID` do ambiente. */
  googleClientId?: string
  /** Chave pública VAPID desta barbearia. Ausente: vale o `VAPID_PUBLIC_KEY` do ambiente. */
  vapidPublicKey?: string
  /** Chave privada VAPID cifrada (`cifrar`, com `DATA_ENCRYPTION_KEY`). Só o envio de push a lê; nunca vai ao front. */
  vapidPrivadaCifrada?: string
  /** O dono do sistema liga no painel para o nome e o logo aparecerem na página do Eniv. Ausente: não aparece. */
  naVitrine?: boolean
  /** Gravada pelo painel do dono (agenda-ai-painel). Ausente: a barbearia ainda não tem assinatura definida. */
  assinatura?: AssinaturaDoc
}

export interface AssinaturaDoc {
  periodo: PeriodoDaAssinatura
  inicio: Date
  validaAte: Date
  /** Valores próprios da barbearia (centavos); o que faltar vale o do sistema. */
  valores?: Partial<ValoresDaAssinatura>
  /** Funcionários (fora o admin) que podem estar ativos. Ausente: sem trava (registros anteriores a esta regra). */
  funcionariosPermitidos?: number
  /** Assinatura do Mercado Pago que paga esta barbearia. Ausente: ainda não assinou (período grátis ou definido à mão pelo dono). */
  mercadoPago?: { preapprovalId: string; status: string }
}

export interface AvisoDoc {
  ativo: boolean
  mensagem: string
  tipo: TipoAviso
  inicio: Date | null
  fim: Date | null
}

export interface ConfiguracaoDoc {
  _id: ObjectId
  tenant: string
  aparencia: AparenciaDto
  aviso: AvisoDoc
  grade: GradeMinutos
  ultrapassaGrade: boolean
  intervaloAtendimentoMin: number
  modoAgenda: ModoAgenda
  janelaSequencia: number
  modoConfirmacao: ModoConfirmacao
  clienteEscolheBarbeiro: boolean
  exigeLoginParaAgendar: boolean
  diasParaAgendar: number
  limiteAgendamentosAtivos: number
  whatsappBarbearia: string
  enderecoBarbearia: string
  funcionamento: FuncionamentoDiaDto[]
  fusoHorario: string
}

export interface CategoriaDoc {
  _id: ObjectId
  tenant: string
  nome: string
  ordem: number
  subcategorias: string[]
  ativa: boolean
}

export interface PerguntaServicoDoc {
  id: string
  enunciado: string
  opcoes: OpcaoPerguntaDto[]
}

export interface ServicoDoc {
  _id: ObjectId
  tenant: string
  categoriaId: ObjectId
  subcategoria: string | null
  nome: string
  descricao: string
  preco: number
  duracaoBaseMin: number
  ordem: number
  ativo: boolean
  /** Reservado para impedir combinações (docs/explore.md, 2.1). Nenhuma regra o usa ainda. */
  restricaoCombinacao: string[]
  perguntas: PerguntaServicoDoc[]
}

interface FolgaDoc {
  /** Dia da folga, "AAAA-MM-DD" no fuso da barbearia. */
  data: string
  motivo: string
}

interface PermissoesDoc {
  recebeAvisos: boolean
}

export interface MembroEquipeDoc {
  _id: ObjectId
  tenant: string
  nome: string
  email: string
  /** Identificador estável da conta Google (`sub`). Gravado no primeiro login e conferido nos seguintes. Ausente: ainda não entrou. */
  googleSub?: string
  papel: Papel
  ativo: boolean
  /** Aparece na agenda como barbeiro. Admin e gerente que também cortam têm isto ligado. */
  atende: boolean
  horarios: HorarioSemanalDto[]
  folgas: FolgaDoc[]
  permissoes: PermissoesDoc
  /** Cor do tema do painel, escolhida por quem usa (uma das de shared/marcas.ts). Sem ela vale a cor padrão. */
  corDoPainel?: string
  /** Versão dos Termos de uso que o admin aceitou (shared/termos.ts) e quando. Ausente: nunca aceitou. */
  termosAceitos?: { versao: string; em: Date }
  criadoEm: Date
}

export interface RespostaReservadaDoc {
  pergunta: string
  opcao: string
}

/** Snapshot do serviço no momento da reserva (nome, preço e duração já com as respostas). */
export interface ServicoReservadoDoc {
  servicoId: ObjectId
  nome: string
  preco: number
  duracaoMin: number
  respostas: RespostaReservadaDoc[]
}

/** Um bloco por pessoa atendida. `barbeiroId` é nulo só se alguém liberar o barbeiro depois (docs/explore.md, 2.4). */
export interface BlocoAgendamentoDoc {
  pessoa: string
  barbeiroId: ObjectId | null
  inicio: Date
  fim: Date
  servicos: ServicoReservadoDoc[]
}

export interface AgendamentoDoc {
  _id: ObjectId
  tenant: string
  /** Código curto, único no tenant; o cliente o cita na conversa do WhatsApp. */
  codigo: string
  /** ID gerado no navegador do cliente: é o segredo que dá acesso ao próprio agendamento. */
  clienteId: string
  status: StatusAgendamento
  blocos: BlocoAgendamentoDoc[]
  duracaoMin: number
  preco: number
  criadoEm: Date
  /** Horário bloqueado pela equipe: ocupa a agenda do barbeiro, mas não tem cliente nem entra nas estatísticas. Ausente = atendimento normal. */
  bloqueio?: boolean
}

/** Cadastro simples de quem agenda sem login. O selo de verificado é de quem tem conta Google (docs/explore.md, 2.6). */
export interface ClienteDoc {
  _id: ObjectId
  tenant: string
  clienteId: string
  nome: string
  /** Telefone cifrado em repouso (AES-256-GCM). */
  telefoneCifrado: string
  /** Índice cego do telefone (`hashDoTelefone`), para achar o cliente por igualdade. Ausente em cadastros sem telefone ou ainda não preenchidos (`npm run clientes:telefone-hash`). */
  telefoneHash?: string
  /** E-mail opcional (da conta Google ou cadastrado pela equipe), cifrado em repouso como o telefone. */
  emailCifrado?: string
  /** Identificador da conta Google; só quem tem é "verificado" (o `clienteId` dessas contas é `conta-<uuid>`). */
  googleSub?: string
  criadoEm: Date
}

/** Aparelho que aceitou receber notificações. `donoId` é o `clienteId` (CLIENTE) ou o id do membro (EQUIPE). */
export interface InscricaoPushDoc {
  _id: ObjectId
  tenant: string
  tipo: 'CLIENTE' | 'EQUIPE'
  donoId: string
  /** Endereço do serviço de push do navegador; identifica o aparelho. */
  endpoint: string
  chaveP256dh: string
  chaveAuth: string
  criadoEm: Date
}

/** Total de um serviço num mês fechado. O nome é o do último atendimento do mês. */
export interface ServicoDoMesDoc {
  servicoId: ObjectId
  nome: string
  quantidade: number
  receita: number
}

/**
 * Resumo de um mês já encerrado (só atendimento concluído), gravado uma vez e nunca reescrito: os agendamentos do mês
 * podem ser apagados depois sem perder o relatório. Mês sem atendimento fica com `servicos` vazio, que marca o mês como fechado.
 */
export interface EstatisticaMensalDoc {
  _id: ObjectId
  tenant: string
  /** "AAAA-MM" no fuso da barbearia. */
  mes: string
  servicos: ServicoDoMesDoc[]
  fechadoEm: Date
}
