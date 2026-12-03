import type { AtendimentosDoDiaDto, AtendimentosDoMesDto } from '../../shared/contracts.ts'
import { diaDaSemana, diasDoMes, primeiroDiaDoMes, somarDias } from '../../shared/calendario.ts'
import { descreverDia } from './dias.ts'

/** `dia` só existe no perfil de quem atende (pagar o funcionário no fim do dia); as estatísticas de serviços usam semana, mês e ano. */
export type VisaoDaFrequencia = 'dia' | 'semana' | 'mes' | 'ano'

export interface BarraDaFrequencia {
  chave: string
  rotulo: string
  quantidade: number
  /** É o dia (ou o mês) de hoje. */
  atual: boolean
}

export interface PeriodoDaFrequencia {
  /** "16/11 – 22/11", "novembro de 2026" ou "2026". */
  titulo: string
  /** Primeiro e último dia do período, "AAAA-MM-DD". */
  inicio: string
  fim: string
  barras: BarraDaFrequencia[]
}

const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'] as const
const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const
const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' })

const doisDigitos = (numero: number): string => String(numero).padStart(2, '0')
const diaEMes = (data: string): string => `${data.slice(8, 10)}/${data.slice(5, 7)}`

type Quantidades = ReadonlyMap<string, number>

function somarPor<Linha extends { quantidade: number }>(linhas: readonly Linha[], chaveDe: (linha: Linha) => string): Map<string, number> {
  const soma = new Map<string, number>()
  for (const linha of linhas) soma.set(chaveDe(linha), (soma.get(chaveDe(linha)) ?? 0) + linha.quantidade)
  return soma
}

function barrasDosDias(inicio: string, quantos: number, quantidades: Quantidades, hoje: string, rotuloDe: (indice: number, dia: string) => string): BarraDaFrequencia[] {
  return Array.from({ length: quantos }, (_, indice) => {
    const dia = somarDias(inicio, indice)
    return { chave: dia, rotulo: rotuloDe(indice, dia), quantidade: quantidades.get(dia) ?? 0, atual: dia === hoje }
  })
}

/** Um dia só: sem barras, porque não há frequência para mostrar (a tela esconde esse bloco). */
function periodoDoDia(ancora: string): PeriodoDaFrequencia {
  return { titulo: descreverDia(ancora), inicio: ancora, fim: ancora, barras: [] }
}

function periodoDaSemana(ancora: string, quantidades: Quantidades, hoje: string): PeriodoDaFrequencia {
  const inicio = somarDias(ancora, -diaDaSemana(ancora))
  const fim = somarDias(inicio, 6)
  return { titulo: `${diaEMes(inicio)} – ${diaEMes(fim)}`, inicio, fim, barras: barrasDosDias(inicio, 7, quantidades, hoje, (indice) => DIAS_CURTOS[indice] ?? '') }
}

function periodoDoMes(ancora: string, quantidades: Quantidades, hoje: string): PeriodoDaFrequencia {
  const inicio = primeiroDiaDoMes(ancora)
  const quantos = diasDoMes(ancora)
  const titulo = NOME_DO_MES.format(new Date(`${inicio}T00:00:00Z`))
  return { titulo, inicio, fim: `${inicio.slice(0, 8)}${doisDigitos(quantos)}`, barras: barrasDosDias(inicio, quantos, quantidades, hoje, (indice) => String(indice + 1)) }
}

/** `dosMeses`: totais dos meses fechados que só existem somados (os de antes do detalhe por dia). */
function periodoDoAno(ancora: string, quantidades: Quantidades, dosMeses: Quantidades, hoje: string): PeriodoDaFrequencia {
  const ano = ancora.slice(0, 4)
  const barras = MESES_CURTOS.map((rotulo, indice) => {
    const chave = `${ano}-${doisDigitos(indice + 1)}`
    const dosDias = [...quantidades].filter(([dia]) => dia.startsWith(chave)).reduce((soma, [, q]) => soma + q, 0)
    const quantidade = dosDias + (dosMeses.get(chave) ?? 0)
    return { chave, rotulo, quantidade, atual: hoje.startsWith(chave) }
  })
  return { titulo: ano, inicio: `${ano}-01-01`, fim: `${ano}-12-31`, barras }
}

/**
 * O período de `ancora` (um dia qualquer dele) na visão escolhida: a semana de domingo a sábado, o mês inteiro dia a dia
 * ou os 12 meses do ano (com os meses antigos vindos dos resumos mensais). Dias sem atendimento ficam com 0, e as pausas
 * aparecem no gráfico. Várias linhas do mesmo dia (uma por serviço) são somadas.
 * Exemplo: `periodoDaFrequencia([], [], 'semana', '2026-11-22', '2026-11-22').titulo` é "22/11 – 28/11".
 */
export function periodoDaFrequencia(dias: readonly Pick<AtendimentosDoDiaDto, 'dia' | 'quantidade'>[], meses: readonly Pick<AtendimentosDoMesDto, 'mes' | 'quantidade'>[], visao: VisaoDaFrequencia, ancora: string, hoje: string): PeriodoDaFrequencia {
  const quantidades = somarPor(dias, (item) => item.dia)
  if (visao === 'dia') return periodoDoDia(ancora)
  if (visao === 'semana') return periodoDaSemana(ancora, quantidades, hoje)
  return visao === 'mes' ? periodoDoMes(ancora, quantidades, hoje) : periodoDoAno(ancora, quantidades, somarPor(meses, (item) => item.mes), hoje)
}

/** Um dia dentro do período anterior (`passo` -1) ou do seguinte (`passo` 1) na mesma visão. */
export function moverPeriodo(ancora: string, visao: VisaoDaFrequencia, passo: -1 | 1): string {
  if (visao === 'dia') return somarDias(ancora, passo)
  if (visao === 'semana') return somarDias(ancora, passo * 7)
  if (visao === 'ano') return `${Number(ancora.slice(0, 4)) + passo}-01-01`
  return primeiroDiaDoMes(ancora, passo)
}
