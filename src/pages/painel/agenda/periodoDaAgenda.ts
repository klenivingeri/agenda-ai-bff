import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { diaDaSemana } from '@/lib/dias.ts'

export type VisaoDaAgenda = 'dia' | 'semana' | 'mes'

/** Como Dia e Semana desenham o dia: horas na grade (como o Google Agenda) ou cartões em lista. */
export type FormaDaAgenda = 'grade' | 'lista'

const MS_POR_DIA = 24 * 60 * 60_000

/** `somarDiasDaData('2026-11-30', 1)` é "2026-12-01". Conta em UTC para o fuso do aparelho não puxar o dia. */
export function somarDiasDaData(data: string, dias: number): string {
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1, dia) + dias * MS_POR_DIA).toISOString().slice(0, 10)
}

/** Data de calendário ("AAAA-MM-DD") de um instante ISO no fuso da barbearia. */
export function dataNoFuso(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))
}

/** Quantos dias tem o mês de uma data "AAAA-MM-DD". */
function diasDoMes(data: string): number {
  const [ano = 0, mes = 1] = data.split('-').map(Number)
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

/** O que pedir ao servidor para cada visão: Dia é o dia escolhido, Semana vai de domingo a sábado e Mês é o mês inteiro do dia escolhido. */
export function periodoDaVisao(visao: VisaoDaAgenda, data: string): { data: string; dias: number } {
  if (visao === 'dia') return { data, dias: 1 }
  if (visao === 'mes') return { data: `${data.slice(0, 8)}01`, dias: diasDoMes(data) }
  return { data: somarDiasDaData(data, -diaDaSemana(data)), dias: 7 }
}

/** Para onde o botão anterior/próximo leva: um dia, uma semana ou um mês (no mês, o dia vira o 1º do mês vizinho). */
export function moverData(visao: VisaoDaAgenda, data: string, sentido: -1 | 1): string {
  if (visao !== 'mes') return somarDiasDaData(data, sentido * (visao === 'dia' ? 1 : 7))
  const [ano = 0, mes = 1] = data.split('-').map(Number)
  return new Date(Date.UTC(ano, mes - 1 + sentido, 1)).toISOString().slice(0, 10)
}

/** Agrupa por dia (no fuso da barbearia) em ordem cronológica; dentro do dia, por horário de início. */
export function agruparPorDia(agendamentos: readonly AgendamentoPainelDto[], fuso: string): [string, AgendamentoPainelDto[]][] {
  const grupos = new Map<string, AgendamentoPainelDto[]>()
  for (const agendamento of [...agendamentos].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const dia = dataNoFuso(agendamento.inicio, fuso)
    grupos.set(dia, [...(grupos.get(dia) ?? []), agendamento])
  }
  return [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b))
}

export interface BarbeiroDaAgenda {
  id: string
  nome: string
}

/** `null` mostra todos. */
export function filtrarPorBarbeiro(agendamentos: readonly AgendamentoPainelDto[], barbeiroId: string | null): AgendamentoPainelDto[] {
  if (barbeiroId === null) return [...agendamentos]
  return agendamentos.filter((agendamento) => agendamento.blocos.some((bloco) => bloco.barbeiroId === barbeiroId))
}

/** Com `ocultar`, tira os cancelados (o que ainda ocupa a agenda continua). */
export function filtrarCancelados(agendamentos: readonly AgendamentoPainelDto[], ocultar: boolean): AgendamentoPainelDto[] {
  return ocultar ? agendamentos.filter((agendamento) => !ehCancelado(agendamento)) : [...agendamentos]
}

/** Quantos dos `cancelados` começam no dia "AAAA-MM-DD" (no fuso da barbearia): o número do círculo ao lado do título do dia. */
export function contarDoDia(cancelados: readonly AgendamentoPainelDto[], data: string, fuso: string): number {
  return cancelados.filter((agendamento) => dataNoFuso(agendamento.inicio, fuso) === data).length
}

export const ehCancelado = (agendamento: Pick<AgendamentoPainelDto, 'status'>): boolean => agendamento.status === 'CANCELLED'

/**
 * Em qual aba cabe cada dia com pendência (a de hoje é a do dia): hoje fica no Dia, o resto da semana de hoje na Semana
 * e o que passa disso, no Mês. Dá a bolinha de cada aba.
 */
export function avisosDasVisoes(diasComPendencia: readonly string[], hoje: string): Record<VisaoDaAgenda, boolean> {
  const inicio = somarDiasDaData(hoje, -diaDaSemana(hoje))
  const fim = somarDiasDaData(inicio, 7)
  const naSemana = (dia: string) => dia >= inicio && dia < fim
  return {
    dia: diasComPendencia.includes(hoje),
    semana: diasComPendencia.some((dia) => dia !== hoje && naSemana(dia)),
    mes: diasComPendencia.some((dia) => !naSemana(dia)),
  }
}

/** Espera o "Aceitar" da equipe: ganha destaque na agenda. */
export const estaPendente = (agendamento: Pick<AgendamentoPainelDto, 'status'>): boolean => agendamento.status === 'PENDING_APPROVAL'
