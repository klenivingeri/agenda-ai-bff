import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { cn } from '@/lib/cn.ts'
import { horaNoFuso } from '@/lib/dias.ts'
import { ALTURA_DA_HORA, blocosDoDia, canceladosPorHora, faixaDaGrade, horaCheiaDoInicio, horaDoClique, type BlocoDaGrade } from './gradeDaAgenda.ts'
import { ehCancelado, estaPendente } from './periodoDaAgenda.ts'

interface GradeDoDiaProps {
  data: string
  /** Todos do dia, cancelados inclusive: a grade os esconde e mostra por hora, pela bolinha. */
  itens: AgendamentoPainelDto[]
  fuso: string
  aoAbrir: (codigo: string) => void
  /** Quando existe, tocar num espaço vazio da grade chama isto com o horário "HH:mm" do ponto tocado. */
  aoAgendarEm?: (hora: string) => void
}

const pixels = (minutos: number): number => (minutos / 60) * ALTURA_DA_HORA

function estiloDoBloco(bloco: BlocoDaGrade, inicioDaGrade: number): CSSProperties {
  return {
    top: pixels(bloco.inicio - inicioDaGrade),
    height: pixels(bloco.fim - bloco.inicio) - 2,
    left: `${(bloco.coluna / bloco.colunas) * 100}%`,
    width: `calc(${100 / bloco.colunas}% - 2px)`,
  }
}

interface BlocoDoAgendamentoProps {
  bloco: BlocoDaGrade
  inicioDaGrade: number
  fuso: string
  aoAbrir: () => void
}

/** Cancelado ganha borda vermelha; pendente, laranja; o resto, cinza. */
const corDoAnel = (agendamento: AgendamentoPainelDto): string => {
  if (ehCancelado(agendamento)) return 'ring-1 ring-danger'
  return estaPendente(agendamento) ? 'ring-1 ring-warning' : 'ring-1 ring-neutro-300'
}

function BlocoDoAgendamento({ bloco, inicioDaGrade, fuso, aoAbrir }: BlocoDoAgendamentoProps) {
  const { agendamento } = bloco
  const servicos = agendamento.blocos.flatMap((b) => b.servicos.map((servico) => servico.nome)).join(', ')
  const destaque = corDoAnel(agendamento)

  return (
    <button type="button" onClick={aoAbrir} title={agendamento.cliente.nome} style={estiloDoBloco(bloco, inicioDaGrade)} className={cn('absolute flex flex-col overflow-hidden rounded-lg bg-bg-component px-2 py-1 text-left transition hover:shadow-md active:bg-neutro-100', destaque, ehCancelado(agendamento) && 'opacity-70')}>
      <span className="truncate text-xs font-bold text-text-default sm:text-sm">{agendamento.cliente.nome}</span>
      <span className="truncate text-xs text-neutro-500">{horaNoFuso(agendamento.inicio, fuso)}–{horaNoFuso(agendamento.fim, fuso)} · {servicos}</span>
    </button>
  )
}

/** As horas cheias da faixa, uma por risco da grade. */
function horasDaFaixa(inicio: number, fim: number): number[] {
  return Array.from({ length: (fim - inicio) / 60 }, (_, i) => inicio + i * 60)
}

const rotuloDaHora = (minutos: number): string => `${String(minutos / 60).padStart(2, '0')}:00`

/** Horas cheias em que o usuário abriu os cancelados pela bolinha. */
function useHorasAbertas(): [ReadonlySet<number>, (minutos: number) => void] {
  const [abertas, definir] = useState<ReadonlySet<number>>(new Set())
  const alternar = (minutos: number) =>
    definir((atual) => {
      const novas = new Set(atual)
      if (!novas.delete(minutos)) novas.add(minutos)
      return novas
    })
  return [abertas, alternar]
}

interface BolinhaDeCanceladosProps {
  minutos: number
  quantidade: number
  aberta: boolean
  aoAlternar: () => void
}

/** Fica sob a hora: diz quantos cancelados começam nela, e toca para mostrar ou esconder. */
function BolinhaDeCancelados({ minutos, quantidade, aberta, aoAlternar }: BolinhaDeCanceladosProps) {
  const hora = rotuloDaHora(minutos)
  const cor = aberta ? 'bg-danger text-white' : 'bg-bg-component text-danger ring-1 ring-danger'
  return (
    <button type="button" aria-pressed={aberta} aria-label={`${aberta ? 'Esconder' : 'Ver'} ${quantidade} cancelado(s) das ${hora}`} onClick={aoAlternar} className={cn('relative mt-1 flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-bold after:absolute after:-inset-2 after:content-[""]', cor)}>
      {quantidade}
    </button>
  )
}

const CLASSE_DO_ROTULO = 'relative -mt-2 block w-10 bg-background text-left text-xs text-neutro-500'

/** A hora na régua. Com `aoAgendar`, vira botão: é o caminho por teclado e leitor de tela para agendar naquela hora (o toque na grade continua valendo). */
function RotuloDaHora({ minutos, aoAgendar }: { minutos: number; aoAgendar?: () => void }) {
  const hora = rotuloDaHora(minutos)
  if (!aoAgendar) return <span className={CLASSE_DO_ROTULO}>{hora}</span>
  return (
    <button type="button" onClick={aoAgendar} aria-label={`Agendar às ${hora}`} className={cn(CLASSE_DO_ROTULO, 'transition after:absolute after:-inset-y-3 after:inset-x-0 after:content-[""] hover:text-text-default')}>
      {hora}
    </button>
  )
}

interface RiscoDaHoraProps {
  minutos: number
  topo: number
  /** Cancelados que começam nesta hora; zero esconde a bolinha. */
  cancelados: number
  aberta: boolean
  aoAlternar: () => void
  aoAgendar?: () => void
}

/** O risco de uma hora cheia, com o rótulo e, se houver cancelados nela, a bolinha logo abaixo. */
function RiscoDaHora({ minutos, topo, cancelados, aberta, aoAlternar, aoAgendar }: RiscoDaHoraProps) {
  return (
    <div className="absolute inset-x-0 border-t border-neutro-200" style={{ top: topo }}>
      <RotuloDaHora minutos={minutos} aoAgendar={aoAgendar} />
      {cancelados > 0 && <BolinhaDeCancelados minutos={minutos} quantidade={cancelados} aberta={aberta} aoAlternar={aoAlternar} />}
    </div>
  )
}

/** Toque em qualquer ponto da grade (inclusive na régua de horas, para o caso de um agendamento ocupar toda a largura) que não seja um botão: agenda no horário tocado. */
function agendarSeVazio(e: MouseEvent<HTMLDivElement>, inicioDaGrade: number, aoAgendarEm: (hora: string) => void) {
  if ((e.target as HTMLElement).closest('button')) return
  aoAgendarEm(horaDoClique(e.clientY - e.currentTarget.getBoundingClientRect().top, inicioDaGrade))
}

const LIMITE_DO_ARRASTO = 8

/** Tocar e arrastar (rolar a tela) não é um toque: o clique que sobra da soltura é descartado antes de chegar aos filhos. */
function useIgnorarArrasto() {
  const origem = useRef({ x: 0, y: 0 })
  const arrastou = useRef(false)

  return {
    onPointerDownCapture: (e: PointerEvent<HTMLDivElement>) => {
      origem.current = { x: e.clientX, y: e.clientY }
      arrastou.current = false
    },
    onPointerMoveCapture: (e: PointerEvent<HTMLDivElement>) => {
      const distancia = Math.hypot(e.clientX - origem.current.x, e.clientY - origem.current.y)
      if (distancia > LIMITE_DO_ARRASTO) arrastou.current = true
    },
    onClickCapture: (e: MouseEvent<HTMLDivElement>) => {
      if (arrastou.current) e.stopPropagation()
      arrastou.current = false
    },
  }
}

/** Dia em grade de horas, como o Google Agenda: régua de horas à esquerda, riscos a cada hora e cada agendamento no seu horário. */
export function GradeDoDia({ data, itens, fuso, aoAbrir, aoAgendarEm }: GradeDoDiaProps) {
  const [abertas, alternar] = useHorasAbertas()
  const ignorarArrasto = useIgnorarArrasto()
  const porHora = canceladosPorHora(itens, fuso, data)
  const faixa = faixaDaGrade(blocosDoDia(itens, fuso, data)) // conta os escondidos: a altura não muda ao abrir a bolinha
  const mostrados = itens.filter((item) => !ehCancelado(item) || abertas.has(horaCheiaDoInicio(item, fuso, data)))

  return (
    <div {...ignorarArrasto} className={cn('relative', aoAgendarEm && 'cursor-cell')} style={{ height: pixels(faixa.fim - faixa.inicio) }} onClick={aoAgendarEm && ((e) => agendarSeVazio(e, faixa.inicio, aoAgendarEm))}>
      {horasDaFaixa(faixa.inicio, faixa.fim).map((minutos) => (
        <RiscoDaHora key={minutos} minutos={minutos} topo={pixels(minutos - faixa.inicio)} cancelados={porHora.get(minutos) ?? 0} aberta={abertas.has(minutos)} aoAlternar={() => alternar(minutos)} aoAgendar={aoAgendarEm && (() => aoAgendarEm(rotuloDaHora(minutos)))} />
      ))}
      <div className="absolute inset-y-0 left-11 right-0">
        {blocosDoDia(mostrados, fuso, data).map((bloco) => (
          <BlocoDoAgendamento key={bloco.agendamento.codigo} bloco={bloco} inicioDaGrade={faixa.inicio} fuso={fuso} aoAbrir={() => aoAbrir(bloco.agendamento.codigo)} />
        ))}
      </div>
    </div>
  )
}
