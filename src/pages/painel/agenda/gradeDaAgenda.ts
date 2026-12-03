import { diaDaSemana } from '../../../../shared/calendario.ts'
import type { AgendamentoPainelDto, FuncionamentoDiaDto, HorarioSemanalDto } from '../../../../shared/contracts.ts'
import { horaNoFuso } from '@/lib/dias.ts'
import { emMinutos } from './horasDoAgendamento.ts'
import { dataNoFuso, ehCancelado } from './periodoDaAgenda.ts'

/** Altura de uma hora na grade, em px. */
export const ALTURA_DA_HORA = 88

const MIN_POR_DIA = 24 * 60
/** Um agendamento muito curto ainda precisa de espaço para ser lido e tocado. */
const DURACAO_MINIMA_VISUAL = 30
/** Quando a barbearia não tem horário no dia (fechada ou sem cadastro), a grade mostra este expediente. */
const EXPEDIENTE_PADRAO = { inicio: 8 * 60, fim: 18 * 60 }

export interface Intervalo {
  inicio: number
  fim: number
}

interface Coluna {
  coluna: number
  colunas: number
}

export interface BlocoDaGrade extends Intervalo, Coluna {
  agendamento: AgendamentoPainelDto
}

/** Minutos desde 00:00 de `data`, no fuso da barbearia. Quem começou antes do dia vale 0; quem termina depois vale 24h. */
export function minutosNoDia(iso: string, fuso: string, data: string): number {
  const dia = dataNoFuso(iso, fuso)
  if (dia < data) return 0
  if (dia > data) return MIN_POR_DIA
  const [hora = 0, minuto = 0] = horaNoFuso(iso, fuso).split(':').map(Number)
  return hora * 60 + minuto
}

function colunaLivre(grupo: readonly (Intervalo & Coluna)[], inicio: number): number {
  const ocupadas = grupo.filter((outro) => outro.fim > inicio).map((outro) => outro.coluna)
  let coluna = 0
  while (ocupadas.includes(coluna)) coluna++
  return coluna
}

/** Separa em grupos de quem se encadeia no tempo: um grupo termina quando o próximo começa depois de todos os fins. Entrada em ordem de início. */
function agruparPorSobreposicao<T extends Intervalo>(itens: readonly T[]): T[][] {
  const grupos: T[][] = []
  let fimDoGrupo = -Infinity
  for (const item of itens) {
    const atual = item.inicio >= fimDoGrupo ? undefined : grupos.at(-1)
    if (atual) atual.push(item)
    else grupos.push([item])
    fimDoGrupo = atual ? Math.max(fimDoGrupo, item.fim) : item.fim
  }
  return grupos
}

/** Primeira coluna livre de cada item (na ordem recebida) e quantas colunas o conjunto usa. */
function alocarColunas(itens: readonly Intervalo[]): { colunas: number[]; usadas: number } {
  const postos: (Intervalo & Coluna)[] = []
  for (const item of itens) postos.push({ ...item, coluna: colunaLivre(postos, item.inicio), colunas: 1 })
  return { colunas: postos.map((posto) => posto.coluna), usadas: Math.max(0, ...postos.map((posto) => posto.coluna + 1)) }
}

/**
 * Quem se sobrepõe no tempo divide a largura: cada um recebe a primeira coluna livre e o grupo todo usa o mesmo total
 * de colunas. Os itens que `aEsquerda` marca ficam sempre nas colunas da esquerda do grupo, antes dos demais.
 * Entrada em ordem de início.
 */
export function distribuirEmColunas<T extends Intervalo>(itens: readonly T[], aEsquerda: (item: T) => boolean = () => false): (T & Coluna)[] {
  const saida: (T & Coluna)[] = []
  for (const grupo of agruparPorSobreposicao(itens)) {
    const esquerda = alocarColunas(grupo.filter(aEsquerda))
    const resto = alocarColunas(grupo.filter((item) => !aEsquerda(item)))
    const proximas = { esquerda: esquerda.colunas.values(), resto: resto.colunas.values() }
    for (const item of grupo) {
      const coluna = aEsquerda(item) ? (proximas.esquerda.next().value ?? 0) : esquerda.usadas + (proximas.resto.next().value ?? 0)
      saida.push({ ...item, coluna, colunas: esquerda.usadas + resto.usadas })
    }
  }
  return saida
}

/** Horário "HH:mm" (de meia em meia hora) do ponto da grade em que o usuário clicou; `deslocamentoY` em px a partir do topo da grade. */
export function horaDoClique(deslocamentoY: number, inicioDaGrade: number): string {
  const minutos = inicioDaGrade + Math.floor(((deslocamentoY / ALTURA_DA_HORA) * 60) / 30) * 30
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}

/** "HH:00" da hora cheia que começa em `minutos` desde 00:00. */
export const rotuloDaHora = (minutos: number): string => `${String(minutos / 60).padStart(2, '0')}:00`

/** Hora cheia (em minutos desde 00:00) em que o agendamento começa neste dia: a linha da grade sob a qual ele fica. */
export const horaCheiaDoInicio = (agendamento: AgendamentoPainelDto, fuso: string, data: string): number =>
  Math.floor(minutosNoDia(agendamento.inicio, fuso, data) / 60) * 60

/** Quantos cancelados começam em cada hora cheia do dia. */
export function canceladosPorHora(agendamentos: readonly AgendamentoPainelDto[], fuso: string, data: string): Map<number, number> {
  const porHora = new Map<number, number>()
  for (const agendamento of agendamentos.filter(ehCancelado)) {
    const hora = horaCheiaDoInicio(agendamento, fuso, data)
    porHora.set(hora, (porHora.get(hora) ?? 0) + 1)
  }
  return porHora
}

/** Agendamentos de um dia já com horário em minutos e coluna, prontos para desenhar na grade. */
export function blocosDoDia(agendamentos: readonly AgendamentoPainelDto[], fuso: string, data: string): BlocoDaGrade[] {
  const intervalos = [...agendamentos]
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((agendamento) => {
      const inicio = minutosNoDia(agendamento.inicio, fuso, data)
      return { agendamento, inicio, fim: Math.max(minutosNoDia(agendamento.fim, fuso, data), inicio + DURACAO_MINIMA_VISUAL) }
    })
  return distribuirEmColunas(intervalos, (intervalo) => ehCancelado(intervalo.agendamento))
}

/** O almoço da pessoa no dia, em minutos; `null` na folga ou sem almoço cadastrado. */
export function almocoDoDia(horarios: readonly HorarioSemanalDto[], data: string): Intervalo | null {
  const dia = horarios.find((horario) => horario.diaSemana === diaDaSemana(data))
  if (!dia?.expediente || !dia.almoco) return null
  return { inicio: emMinutos(dia.almoco.inicio), fim: emMinutos(dia.almoco.fim) }
}

/**
 * A hora cheia que começa em `minutos` está fora do expediente de quem está logado (folga, ou antes/depois do horário dele)? A
 * grade mostra o horário da loja inteiro e enfraquece estas horas. Sem horário semanal cadastrado não há o que comparar: nenhuma fica fraca.
 */
export function horaForaDoExpedienteDaPessoa(horarios: readonly HorarioSemanalDto[], data: string, minutos: number): boolean {
  if (horarios.length === 0) return false
  const expediente = horarios.find((horario) => horario.diaSemana === diaDaSemana(data))?.expediente
  if (!expediente) return true
  return minutos + 60 <= emMinutos(expediente.inicio) || minutos >= emMinutos(expediente.fim)
}

/**
 * Minuto da grade onde vai o texto "Final do expediente": o fim do expediente de quem está logado; sem horário semanal, o fim da
 * barbearia. `null` na folga (não há fim de expediente para marcar).
 */
export function fimDoExpedienteNaGrade(horarios: readonly HorarioSemanalDto[], data: string, fimDaBarbearia: number): number | null {
  if (horarios.length === 0) return fimDaBarbearia
  const expediente = horarios.find((horario) => horario.diaSemana === diaDaSemana(data))?.expediente
  return expediente ? emMinutos(expediente.fim) : null
}

/** Horário de funcionamento da barbearia em `data`, em minutos; sem horário no dia vale o expediente padrão da grade. */
export function expedienteDaBarbearia(funcionamento: readonly FuncionamentoDiaDto[], data: string): Intervalo {
  const expediente = funcionamento.find((dia) => dia.diaSemana === diaDaSemana(data))?.expediente
  return expediente ? { inicio: emMinutos(expediente.inicio), fim: emMinutos(expediente.fim) } : EXPEDIENTE_PADRAO
}

/** Faixa de horas da grade, em minutos e em horas cheias: o expediente da barbearia, esticado se algum agendamento sair dele. */
export function faixaDaGrade(blocos: readonly Intervalo[], expediente: Intervalo = EXPEDIENTE_PADRAO): Intervalo {
  const inicio = Math.min(expediente.inicio, ...blocos.map((bloco) => bloco.inicio))
  const fim = Math.min(MIN_POR_DIA, Math.max(expediente.fim, ...blocos.map((bloco) => bloco.fim)))
  return { inicio: Math.floor(inicio / 60) * 60, fim: Math.ceil(fim / 60) * 60 }
}
