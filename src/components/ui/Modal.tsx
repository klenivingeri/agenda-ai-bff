import { useId, useRef, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useFocoInicial } from '@/hooks/useFocoInicial.ts'
import { useTeclaEscape } from '@/hooks/useTeclaEscape.ts'
import { useTravaScroll } from '@/hooks/useTravaScroll.ts'
import { Button } from './Button.tsx'

interface CabecalhoProps {
  idDoTitulo: string
  titulo: string
  acoes?: ReactNode
  aoFechar: () => void
}

function CabecalhoDoModal({ idDoTitulo, titulo, acoes, aoFechar }: CabecalhoProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id={idDoTitulo} className="text-lg font-bold text-text-default">
        {titulo}
      </h2>
      <div className="flex items-center gap-1">
        {acoes}
        <Button variante="fantasma" tamanho="icone" aria-label="Fechar" onClick={aoFechar}>
          <X aria-hidden="true" className="h-5 w-5" />
        </Button>
      </div>
    </div>
  )
}

const FUNDO = 'fixed inset-0 z-50 flex animate-fade-in justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4'
const JANELA = 'max-h-[92dvh] w-full overflow-y-auto overscroll-contain bg-bg-component p-5 shadow-xl ring-1 ring-neutro-200 outline-none sm:max-w-md sm:animate-pop-in sm:rounded-2xl sm:pb-5 sm:pt-5'

// Celular: folha que sobe da base, ou desce do topo (`deCima`: o teclado não cobre os campos de texto). A partir de `sm`: janela central.
const POR_ORIGEM = {
  base: {
    fundo: `${FUNDO} items-end`,
    janela: `${JANELA} animate-sheet-up rounded-t-2xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]`,
  },
  topo: {
    fundo: `${FUNDO} items-start`,
    janela: `${JANELA} animate-sheet-down rounded-b-2xl pt-[calc(1.25rem+env(safe-area-inset-top))]`,
  },
} as const

/** Só fecha se o clique começou E terminou no fundo: arrastar de dentro da janela para fora não fecha. */
function useFecharPeloFundo(aoFechar: () => void) {
  const comecouNoFundo = useRef(false)
  const aoPressionar = (evento: PointerEvent) => {
    comecouNoFundo.current = evento.target === evento.currentTarget
  }
  const aoClicar = (evento: MouseEvent) => {
    if (comecouNoFundo.current && evento.target === evento.currentTarget) aoFechar()
    comecouNoFundo.current = false
  }
  return { aoPressionar, aoClicar }
}

interface ModalProps {
  titulo: string
  /** Botões de ícone ao lado do X do cabeçalho (ex.: editar). */
  acoes?: ReactNode
  aoFechar: () => void
  /** No celular a folha desce do topo em vez de subir da base: com o teclado aberto, os campos de texto ficam à vista. */
  deCima?: boolean
  children: ReactNode
}

/**
 * Modal único do app: folha no celular, janela no computador. Fecha no X, no Esc e ao tocar no fundo.
 * Quem usa decide quando montar: `{aberto && <Modal ... />}`.
 */
export function Modal({ titulo, acoes, aoFechar, deCima = false, children }: ModalProps) {
  const classes = POR_ORIGEM[deCima ? 'topo' : 'base']
  const idDoTitulo = useId()
  const janela = useRef<HTMLDivElement>(null)
  useTeclaEscape(aoFechar)
  useTravaScroll(true)
  useFocoInicial(janela)

  const { aoPressionar, aoClicar } = useFecharPeloFundo(aoFechar)

  return createPortal(
    <div className={classes.fundo} onPointerDown={aoPressionar} onClick={aoClicar}>
      <div ref={janela} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={idDoTitulo} className={classes.janela}>
        <CabecalhoDoModal idDoTitulo={idDoTitulo} titulo={titulo} acoes={acoes} aoFechar={aoFechar} />
        {children}
      </div>
    </div>,
    document.body,
  )
}
