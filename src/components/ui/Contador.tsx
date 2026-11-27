import { Minus, Plus } from 'lucide-react'
import { Button } from './Button.tsx'

interface ContadorProps {
  valor: number
  aoMudar: (valor: number) => void
  rotulo: string
  minimo?: number
  maximo?: number
}

/** Quantidade com botões − e +, respeitando o mínimo e o máximo. */
export function Contador({ valor, aoMudar, rotulo, minimo = 0, maximo = Infinity }: ContadorProps) {
  return (
    <div role="group" aria-label={rotulo} className="flex items-center gap-2">
      <Button variante="secundario" tamanho="icone" className="rounded-full" aria-label={`Diminuir ${rotulo}`} disabled={valor <= minimo} onClick={() => aoMudar(valor - 1)}>
        <Minus aria-hidden="true" className="h-5 w-5" />
      </Button>
      <output aria-live="polite" className="w-6 text-center text-lg font-semibold text-text-default">
        {valor}
      </output>
      <Button tamanho="icone" className="rounded-full" aria-label={`Aumentar ${rotulo}`} disabled={valor >= maximo} onClick={() => aoMudar(valor + 1)}>
        <Plus aria-hidden="true" className="h-5 w-5" />
      </Button>
    </div>
  )
}
