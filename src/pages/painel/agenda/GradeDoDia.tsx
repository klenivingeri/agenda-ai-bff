import { Clock } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import type { AgendamentoPainelDto, HorarioSemanalDto } from '../../../../shared/contracts.ts'
import { cn } from '@/lib/cn.ts'
import { horaNoFuso } from '@/lib/dias.ts'
import { ALTURA_DA_HORA, almocoDoDia, blocosDoDia, canceladosPorHora, faixaDaGrade, horaCheiaDoInicio, horaDoClique, minutosNoDia, rotuloDaHora, type BlocoDaGrade, type Intervalo } from './gradeDaAgenda.ts'
import { BotaoDeBloquear, FaixasDosBloqueios } from './BloqueiosDaGrade.tsx'
import { dataNoFuso, ehCancelado, estaPendente } from './periodoDaAgenda.ts'
import { useBloqueiosDoDia } from './useBloqueiosDoDia.ts'

interface GradeDoDiaProps {
  data: string
  /** Todos do dia, cancelados inclusive: a grade os esconde e mostra por hora, pela bolinha. */
  itens: AgendamentoPainelDto[]
  fuso: string
  aoAbrir: (codigo: string) => void
  /** Quando existe, tocar num espaço vazio da grade chama isto com o horário "HH:mm" do ponto tocado. */
  aoAgendarEm?: (hora: string) => void
  /** Horário semanal de quem está logado: o relógio na régua marca o almoço dele. */
  meusHorarios?: readonly HorarioSemanalDto[]
  /** Funcionamento da barbearia no dia: define a faixa da grade (agendamentos fora dele a esticam). Sem ele vale o padrão. */
  expediente?: Intervalo
  /** Horários bloqueados do dia (emergência): saem da lista de agendamentos e aparecem como faixa vermelha na hora. */
  bloqueios?: AgendamentoPainelDto[]
  /** Quando existe, cada hora ganha o botão de bloquear; recebe "HH:00" e só resolve quando o servidor gravou. */
  aoBloquear?: (hora: string) => Promise<void>
  aoDesbloquear?: (codigo: string) => Promise<void>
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

/** Até esta duração (min) o cartão é baixo (42px): o nome fica no tamanho menor para sobrar espaço ao horário. Os mais longos têm espaço e o nome cresce. */
const DURACAO_DO_CARTAO_CURTO = 30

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
    <button type="button" onClick={aoAbrir} title={agendamento.cliente.nome} style={estiloDoBloco(bloco, inicioDaGrade)} className={cn('pointer-events-auto absolute flex flex-col overflow-hidden rounded-lg bg-bg-component px-2 py-1 text-left transition hover:shadow-md active:bg-neutro-100', destaque, ehCancelado(agendamento) && 'opacity-70')}>
      <span className={cn('truncate font-bold text-text-default', bloco.fim - bloco.inicio > DURACAO_DO_CARTAO_CURTO ? 'text-sm sm:text-base' : 'text-xs sm:text-sm')}>{agendamento.cliente.nome}</span>
      <span className="truncate text-xs text-neutro-500">{horaNoFuso(agendamento.inicio, fuso)}–{horaNoFuso(agendamento.fim, fuso)} · {servicos}</span>
    </button>
  )
}

/** Relógio na régua, com o texto "Almoço", no meio do intervalo do almoço de quem está logado. */
function RelogioDoAlmoco({ horarios, data, inicioDaGrade }: { horarios: readonly HorarioSemanalDto[]; data: string; inicioDaGrade: number }) {
  const almoco = almocoDoDia(horarios, data)
  if (!almoco) return null
  const meio = pixels((almoco.inicio + almoco.fim) / 2 - inicioDaGrade)
  return (
    <div className="pointer-events-none absolute left-0 flex w-6 -translate-y-1/2 flex-col items-center text-neutro-500" style={{ top: meio }}>
      <Clock aria-hidden="true" className="h-6 w-6" />
      <span className="whitespace-nowrap text-[9px] font-semibold leading-tight">Almoço</span>
    </div>
  )
}

/** As horas cheias da faixa, uma por risco da grade. */
function horasDaFaixa(inicio: number, fim: number): number[] {
  return Array.from({ length: (fim - inicio) / 60 }, (_, i) => inicio + i * 60)
}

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
  /** Almoço de quem está logado: nele não há marcas de 15/30/45. */
  almoco?: Intervalo | null
  /** Botão de bloquear a hora, no canto direito, no fim do slot. O agendamento da hora fica por cima dele: para bloquear, cancele o agendamento. */
  bloqueio?: ReactNode
}

/** O risco de uma hora cheia, com o rótulo, a bolinha de cancelados (se houver) logo abaixo e, do lado direito, o botão de bloquear. */
function RiscoDaHora({ minutos, topo, cancelados, aberta, aoAlternar, aoAgendar, almoco, bloqueio }: RiscoDaHoraProps) {
  return (
    <div className="absolute inset-x-0 border-t border-neutro-200" style={{ top: topo }}>
      <RotuloDaHora minutos={minutos} aoAgendar={aoAgendar} />
      {cancelados > 0 && <BolinhaDeCancelados minutos={minutos} quantidade={cancelados} aberta={aberta} aoAlternar={aoAlternar} />}
      <MarcasDosQuartos hora={minutos} almoco={almoco} />
      {bloqueio}
    </div>
  )
}

const QUARTOS_DA_HORA = [15, 30, 45]

/** Os minutos 15, 30 e 45 na régua, bem claros e sem risco, só para situar o olho entre uma hora e outra. */
function MarcasDosQuartos({ hora, almoco }: { hora: number; almoco?: Intervalo | null }) {
  const foraDoAlmoco = (minutos: number) => !almoco || hora + minutos < almoco.inicio || hora + minutos >= almoco.fim
  return QUARTOS_DA_HORA.filter(foraDoAlmoco).map((minutos) => (
    <span key={minutos} aria-hidden="true" className="pointer-events-none absolute left-0 w-7 -translate-y-1/2 select-none text-right text-[9px] leading-none text-neutro-300" style={{ top: pixels(minutos) }}>
      {minutos}
    </span>
  ))
}

/**
 * A última linha da grade: a hora em que o expediente acaba (ex.: 18:00), com o texto "Final do expediente" logo abaixo, na
 * margem que a grade reserva. Não recebe toque (não se agenda nem se bloqueia depois do fim) e não tem botões.
 */
function RiscoDoFimDoExpediente({ minutos, topo }: { minutos: number; topo: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t border-neutro-200" style={{ top: topo }}>
      <span className={CLASSE_DO_ROTULO}>{rotuloDaHora(minutos)}</span>
      <span className="absolute left-0 top-4 whitespace-nowrap text-[10px] font-semibold text-neutro-500">Final do expediente</span>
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

interface BlocosDoDiaProps {
  itens: AgendamentoPainelDto[]
  data: string
  fuso: string
  inicioDaGrade: number
  aoAbrir: (codigo: string) => void
}

function BlocosDoDia({ itens, data, fuso, inicioDaGrade, aoAbrir }: BlocosDoDiaProps) {
  return (
    <div className="pointer-events-none absolute inset-y-0 left-11 right-0">
      {blocosDoDia(itens, fuso, data).map((bloco) => (
        <BlocoDoAgendamento key={bloco.agendamento.codigo} bloco={bloco} inicioDaGrade={inicioDaGrade} fuso={fuso} aoAbrir={() => aoAbrir(bloco.agendamento.codigo)} />
      ))}
    </div>
  )
}

const UM_MINUTO = 60_000

/** O instante de agora, atualizado a cada minuto. */
function useAgora(): Date {
  const [agora, definir] = useState(() => new Date())
  useEffect(() => {
    const id = setInterval(() => definir(new Date()), UM_MINUTO)
    return () => clearInterval(id)
  }, [])
  return agora
}

/** Risco na cor do tema no minuto atual, como no Google Agenda. Só no dia de hoje e dentro da faixa da grade. */
function RiscoDeAgora({ data, fuso, faixa }: { data: string; fuso: string; faixa: Intervalo }) {
  const iso = useAgora().toISOString()
  if (dataNoFuso(iso, fuso) !== data) return null
  const minutos = minutosNoDia(iso, fuso, data)
  if (minutos < faixa.inicio || minutos > faixa.fim) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 bg-brand-default" style={{ top: pixels(minutos - faixa.inicio) }}>
      <span className="absolute left-10 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-brand-default" />
    </div>
  )
}

/** Dia em grade de horas, como o Google Agenda: régua de horas à esquerda, riscos a cada hora e cada agendamento no seu horário. */
export function GradeDoDia({ data, itens, fuso, aoAbrir, aoAgendarEm, meusHorarios = [], expediente, bloqueios = [], aoBloquear, aoDesbloquear }: GradeDoDiaProps) {
  const [abertas, alternar] = useHorasAbertas()
  const toque = useBloqueiosDoDia({ data, fuso, bloqueios, aoBloquear, aoDesbloquear })
  const ignorarArrasto = useIgnorarArrasto()
  const porHora = canceladosPorHora(itens, fuso, data)
  const faixa = faixaDaGrade(blocosDoDia(itens, fuso, data), expediente) // conta os escondidos: a altura não muda ao abrir a bolinha
  const mostrados = itens.filter((item) => !ehCancelado(item) || abertas.has(horaCheiaDoInicio(item, fuso, data)))

  return (
    <div {...ignorarArrasto} className={cn('relative mb-6', aoAgendarEm && 'cursor-cell')} style={{ height: pixels(faixa.fim - faixa.inicio) }} onClick={aoAgendarEm && ((e) => agendarSeVazio(e, faixa.inicio, aoAgendarEm))}>
      {horasDaFaixa(faixa.inicio, faixa.fim).map((minutos) => (
        <RiscoDaHora key={minutos} minutos={minutos} topo={pixels(minutos - faixa.inicio)} cancelados={porHora.get(minutos) ?? 0} aberta={abertas.has(minutos)} aoAlternar={() => alternar(minutos)} aoAgendar={aoAgendarEm && (() => aoAgendarEm(rotuloDaHora(minutos)))} almoco={almocoDoDia(meusHorarios, data)} bloqueio={aoBloquear && !toque.bloqueadas.has(minutos) ? <BotaoDeBloquear hora={rotuloDaHora(minutos)} carregando={toque.pendente?.minutos === minutos} aoTocar={() => toque.alternar({ minutos, acao: 'bloquear' })} /> : undefined} />
      ))}
      <RiscoDoFimDoExpediente minutos={faixa.fim} topo={pixels(faixa.fim - faixa.inicio)} />
      <RelogioDoAlmoco horarios={meusHorarios} data={data} inicioDaGrade={faixa.inicio} />
      <BlocosDoDia itens={mostrados} data={data} fuso={fuso} inicioDaGrade={faixa.inicio} aoAbrir={aoAbrir} />
      <FaixasDosBloqueios bloqueadas={toque.bloqueadas} pendente={toque.pendente} inicioDaGrade={faixa.inicio} aoTocar={toque.alternar} />
      <RiscoDeAgora data={data} fuso={fuso} faixa={faixa} />
    </div>
  )
}
