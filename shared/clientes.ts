import type { StatusAgendamento } from './contracts.ts'

/** Cliente na aba Clientes do painel. O telefone vem decifrado: só quem tem acesso à página o recebe. */
export interface ClientePainelDto {
  /** ID do navegador (UUID) ou da conta Google (`conta-<uuid>`) (docs/explore.md, 2.6). É a chave nas rotas. */
  clienteId: string
  nome: string
  telefone: string
  /** E-mail cadastrado pela equipe; vazio quando não há. */
  email: string
  /** Selo de verificado: o cliente entrou com a conta Google. */
  verificado: boolean
  criadoEm: string
}

/** Um agendamento do cliente na lista por mês. `inicio` em ISO. */
export interface AgendamentoDoClienteDto {
  inicio: string
  status: StatusAgendamento
}

export interface ResumoDoClienteDto {
  total: number
  concluidos: number
  faltas: number
  cancelados: number
}

export interface ClienteDetalheDto extends ClientePainelDto {
  /** Hoje, "AAAA-MM-DD" no fuso da barbearia: o fim do mapa de frequência. */
  hoje: string
  /** Fuso da barbearia: os horários do histórico são mostrados nele. */
  fusoHorario: string
  /** Conta todos os agendamentos do cliente, de qualquer status. */
  resumo: ResumoDoClienteDto
  /** Agendamentos de qualquer status desde o primeiro mês do calendário (inclui os futuros), do mais recente para o mais antigo. */
  agendamentos: AgendamentoDoClienteDto[]
}

/** Quantos clientes a lista do painel mostra por página. */
export const CLIENTES_POR_PAGINA = 10

/** Uma página da lista de clientes (já filtrada pela busca). `pagina` começa em 1 e vem ajustada ao que existe. */
export interface ClientesPaginaDto {
  clientes: ClientePainelDto[]
  pagina: number
  totalDePaginas: number
  /** Clientes que combinam com a busca, somando todas as páginas. */
  total: number
}

export interface ClientePedidoDto {
  nome: string
  telefone: string
  /** Opcional: vazio não guarda e-mail. */
  email: string
}

/** Meses do calendário de frequência: o mês de hoje e os anteriores, todos inteiros. */
export const MESES_DA_FREQUENCIA = 6

/**
 * Primeiro dia coberto pelo calendário de frequência: dia 1 do mês de hoje menos `meses - 1` meses.
 * Exemplo: `primeiroDiaDoPeriodo('2026-11-22')` é "2026-06-01".
 */
export function primeiroDiaDoPeriodo(hoje: string, meses: number = MESES_DA_FREQUENCIA): string {
  const [ano = 0, mes = 1] = hoje.split('-').map(Number)
  const indice = ano * 12 + (mes - 1) - (meses - 1)
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}-01`
}
