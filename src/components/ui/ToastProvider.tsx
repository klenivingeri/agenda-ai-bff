import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, X } from 'lucide-react'
import { cn } from '@/lib/cn.ts'
import { ContextoToast, type TipoDeToast } from './toastContext.ts'

const DURACAO_MS = 4000

interface ItemDeToast {
  id: number
  tipo: TipoDeToast
  mensagem: string
}

const ICONES = { sucesso: CircleCheck, erro: CircleAlert, info: Info } as const

const ESTILOS: Record<TipoDeToast, string> = {
  sucesso: 'text-success',
  erro: 'text-danger',
  info: 'text-brand-default',
}

function useFilaDeToasts() {
  const [itens, setItens] = useState<ItemDeToast[]>([])
  const proximoId = useRef(0)

  const remover = useCallback((id: number) => setItens((atuais) => atuais.filter((item) => item.id !== id)), [])

  const mostrar = useCallback(
    (tipo: TipoDeToast, mensagem: string) => {
      const id = proximoId.current++
      setItens((atuais) => [...atuais, { id, tipo, mensagem }])
      window.setTimeout(() => remover(id), DURACAO_MS)
    },
    [remover],
  )

  return { itens, mostrar, remover }
}

function Toast({ item, aoFechar }: { item: ItemDeToast; aoFechar: () => void }) {
  const Icone = ICONES[item.tipo]
  return (
    <div className="pointer-events-auto flex w-full max-w-md animate-toast-in items-start gap-3 rounded-xl bg-bg-component px-4 py-3 text-sm shadow-xl ring-1 ring-neutro-200">
      <Icone aria-hidden="true" className={cn('mt-0.5 h-5 w-5 flex-none', ESTILOS[item.tipo])} />
      <p className="min-w-0 flex-1 text-text-default">{item.mensagem}</p>
      <button type="button" aria-label="Fechar aviso" onClick={aoFechar} className="-mr-1 flex h-6 w-6 flex-none items-center justify-center text-neutro-400 hover:text-text-default">
        <X aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  )
}

interface RegiaoProps {
  itens: readonly ItemDeToast[]
  aoFechar: (id: number) => void
}

function RegiaoDeToasts({ itens, aoFechar }: RegiaoProps) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 top-4 z-[60] flex flex-col items-center gap-2">
      {itens.map((item) => (
        <Toast key={item.id} item={item} aoFechar={() => aoFechar(item.id)} />
      ))}
    </div>
  )
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const { itens, mostrar, remover } = useFilaDeToasts()
  const valor = useMemo(() => ({ mostrar }), [mostrar])

  return (
    <ContextoToast.Provider value={valor}>
      {children}
      <RegiaoDeToasts itens={itens} aoFechar={remover} />
    </ContextoToast.Provider>
  )
}
