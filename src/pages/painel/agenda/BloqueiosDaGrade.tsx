import { useEffect, useState, type ReactNode } from 'react'
import { Ban } from 'lucide-react'
import { cn } from '@/lib/cn.ts'
import { ALTURA_DA_HORA, rotuloDaHora } from './gradeDaAgenda.ts'
import { DURACAO_DO_BLOQUEIO_MS, type BloqueioPendente } from './useToqueDeBloqueio.ts'

/** `bloqueando`/`desbloqueando`: a linha está carregando; `bloqueado`: o horário já está bloqueado no banco. */
export type EstadoDaFaixa = 'bloqueando' | 'desbloqueando' | 'bloqueado'

const ATRASO_PARA_ANIMAR_MS = 20
/** Lado do botão de bloquear, em px (h-5 w-5). */
const TAMANHO_DO_BOTAO = 20

/** A linha vermelha cresce de 0 a 100% ao bloquear e encolhe de 100% a 0 ao desbloquear; bloqueado, já nasce inteira e não anima. */
function useLinhaCheia(estado: EstadoDaFaixa): boolean {
  const [cheia, definirCheia] = useState(estado !== 'bloqueando')
  useEffect(() => {
    const id = setTimeout(() => definirCheia(estado !== 'desbloqueando'), ATRASO_PARA_ANIMAR_MS)
    return () => clearTimeout(id)
  }, [estado])
  return cheia
}

interface FaixaDoBloqueioProps {
  topo: number
  hora: string
  estado: EstadoDaFaixa
  aoTocar: () => void
}

/**
 * A hora bloqueada, de ponta a ponta da grade. Carregando, o fundo vermelho e a linha do meio avançam juntos e o sinal ainda
 * não aparece; quando o bloqueio é confirmado, o sinal entra. Ao desbloquear, o sinal some e o vermelho recua. Tocar desfaz ou cancela.
 */
export function FaixaDoBloqueio({ topo, hora, estado, aoTocar }: FaixaDoBloqueioProps) {
  const cheia = useLinhaCheia(estado)
  const carregando = estado !== 'bloqueado'
  const rotulo = estado === 'bloqueado' ? `Desbloquear ${hora}` : `Cancelar: ${hora}`
  return (
    <button type="button" aria-label={rotulo} title={rotulo} onClick={aoTocar} className="absolute inset-x-0 z-10 flex items-center justify-center overflow-hidden" style={{ top: topo, height: ALTURA_DA_HORA }}>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 overflow-hidden transition-[width] ease-linear motion-reduce:transition-none" style={{ width: cheia ? '100%' : '0%', transitionDuration: carregando ? `${DURACAO_DO_BLOQUEIO_MS}ms` : '0ms' }}>
        <span className="absolute inset-0 bg-danger/10" />
        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-danger" />
      </span>
      <Ban aria-hidden="true" className={cn('relative h-9 w-9 text-danger transition duration-200 ease-out motion-reduce:transition-none', carregando ? 'scale-50 opacity-0' : 'scale-100 opacity-100')} />
    </button>
  )
}

interface BotaoDeBloquearProps {
  hora: string
  /** A linha desta hora está carregando: o botão vira "cancelar". */
  carregando: boolean
  aoTocar: () => void
}

/** No canto direito, no fim do slot da hora, discreto (pouco usado): começa a bloquear a hora; durante o carregamento, cancela. Fica sob os agendamentos: hora ocupada não se bloqueia. */
export function BotaoDeBloquear({ hora, carregando, aoTocar }: BotaoDeBloquearProps): ReactNode {
  const rotulo = carregando ? `Cancelar bloqueio das ${hora}` : `Bloquear ${hora}`
  const cor = carregando ? 'text-danger' : 'text-neutro-400 hover:text-danger focus-visible:text-danger'
  return (
    <button type="button" aria-label={rotulo} title={rotulo} aria-pressed={carregando} onClick={aoTocar} style={{ top: ALTURA_DA_HORA - TAMANHO_DO_BOTAO - 4 }} className={cn('absolute right-1 flex h-5 w-5 items-center justify-center rounded-full transition-colors after:absolute after:-inset-2 after:content-[""]', cor)}>
      <Ban aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  )
}

interface FaixasDosBloqueiosProps {
  /** Horas cheias já bloqueadas no banco (minutos desde 00:00 -> código). */
  bloqueadas: ReadonlyMap<number, string>
  pendente: BloqueioPendente | null
  inicioDaGrade: number
  aoTocar: (alvo: BloqueioPendente) => void
}

function estadoDaHora(minutos: number, pendente: BloqueioPendente | null): EstadoDaFaixa {
  if (pendente?.minutos !== minutos) return 'bloqueado'
  return pendente.acao === 'bloquear' ? 'bloqueando' : 'desbloqueando'
}

/** Uma faixa para cada hora bloqueada e para a hora que está sendo bloqueada agora (ainda não gravada). */
export function FaixasDosBloqueios({ bloqueadas, pendente, inicioDaGrade, aoTocar }: FaixasDosBloqueiosProps) {
  const horas = new Set([...bloqueadas.keys(), ...(pendente ? [pendente.minutos] : [])])
  return [...horas].map((minutos) => (
    <FaixaDoBloqueio key={minutos} topo={((minutos - inicioDaGrade) / 60) * ALTURA_DA_HORA} hora={rotuloDaHora(minutos)} estado={estadoDaHora(minutos, pendente)} aoTocar={() => aoTocar({ minutos, acao: pendente?.minutos === minutos ? pendente.acao : 'desbloquear' })} />
  ))
}
