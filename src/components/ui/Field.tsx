import { useId, type InputHTMLAttributes, type SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/cn.ts'

interface CampoBaseProps {
  /** Com `required`, o rótulo ganha um * no final. Campo opcional fica sem marca. */
  rotulo: string
  erro?: string
  dica?: string
}

const classesDoControle = (erro?: string): string =>
  cn(
    'h-11 w-full rounded-lg px-3 text-sm ring-1 transition',
    erro ? 'ring-danger' : 'ring-neutro-300 focus:ring-brand-default',
  )

const idDaMensagem = (id: string, { erro, dica }: Pick<CampoBaseProps, 'erro' | 'dica'>): string | undefined =>
  erro || dica ? `${id}-mensagem` : undefined

function Mensagem({ id, erro, dica }: { id?: string } & Pick<CampoBaseProps, 'erro' | 'dica'>) {
  if (!id) return null
  return (
    <p id={id} className={cn('text-xs', erro ? 'text-danger' : 'text-neutro-500')}>
      {erro ?? dica}
    </p>
  )
}

type CampoDeTextoProps = CampoBaseProps & InputHTMLAttributes<HTMLInputElement>

const comMarca = (rotulo: string, obrigatorio?: boolean): string => (obrigatorio ? `${rotulo} *` : rotulo)

export function CampoDeTexto({ rotulo, erro, dica, className, ...resto }: CampoDeTextoProps) {
  const id = useId()
  const idMensagem = idDaMensagem(id, { erro, dica })

  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="text-sm font-medium text-text-default">
        {comMarca(rotulo, resto.required)}
      </label>
      <input id={id} aria-invalid={Boolean(erro)} aria-describedby={idMensagem} className={classesDoControle(erro)} {...resto} />
      <Mensagem id={idMensagem} erro={erro} dica={dica} />
    </div>
  )
}

type CampoDeSelecaoProps = CampoBaseProps & SelectHTMLAttributes<HTMLSelectElement>

export function CampoDeSelecao({ rotulo, erro, dica, className, children, ...resto }: CampoDeSelecaoProps) {
  const id = useId()
  const idMensagem = idDaMensagem(id, { erro, dica })

  return (
    <div className={cn('space-y-1', className)}>
      <label htmlFor={id} className="text-sm font-medium text-text-default">
        {comMarca(rotulo, resto.required)}
      </label>
      <select id={id} aria-invalid={Boolean(erro)} aria-describedby={idMensagem} className={classesDoControle(erro)} {...resto}>
        {children}
      </select>
      <Mensagem id={idMensagem} erro={erro} dica={dica} />
    </div>
  )
}
