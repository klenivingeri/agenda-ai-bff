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

const CLASSES_DO_FUNDO =
  'fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-black/40 backdrop-blur-sm sm:items-center sm:p-4'

// Celular: folha que sobe da base. A partir de `sm`: janela central.
const CLASSES_DA_JANELA =
  'max-h-[92dvh] w-full animate-sheet-up overflow-y-auto rounded-t-2xl bg-bg-component p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl ring-1 ring-neutro-200 outline-none sm:max-w-md sm:animate-pop-in sm:rounded-2xl sm:pb-5'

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
  children: ReactNode
}

/**
 * Modal único do app: folha no celular, janela no computador. Fecha no X, no Esc e ao tocar no fundo.
 * Quem usa decide quando montar: `{aberto && <Modal ... />}`.
 */
export function Modal({ titulo, acoes, aoFechar, children }: ModalProps) {
  const idDoTitulo = useId()
  const janela = useRef<HTMLDivElement>(null)
  useTeclaEscape(aoFechar)
  useTravaScroll(true)
  useFocoInicial(janela)

  const { aoPressionar, aoClicar } = useFecharPeloFundo(aoFechar)

  return createPortal(
    <div className={CLASSES_DO_FUNDO} onPointerDown={aoPressionar} onClick={aoClicar}>
      <div ref={janela} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={idDoTitulo} className={CLASSES_DA_JANELA}>
        <CabecalhoDoModal idDoTitulo={idDoTitulo} titulo={titulo} acoes={acoes} aoFechar={aoFechar} />
        {children}
      </div>
    </div>,
    document.body,
  )
}
