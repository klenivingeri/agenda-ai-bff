import { Ban } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'

interface BotaoDosCanceladosProps {
  /** `true` quando os cancelados estão escondidos. */
  ocultando: boolean
  aoAlternar: () => void
}

/** Esconde ou mostra os agendamentos cancelados na Agenda. Sem fundo; o ícone fica na cor da marca quando eles estão escondidos. */
export function BotaoDosCancelados({ ocultando, aoAlternar }: BotaoDosCanceladosProps) {
  const rotulo = ocultando ? 'Mostrar cancelados' : 'Ocultar cancelados'
  return (
    <Button variante="fantasma" tamanho="icone" aria-label={rotulo} aria-pressed={ocultando} title={rotulo} onClick={aoAlternar} className={ocultando ? 'text-brand-default' : undefined}>
      <Ban aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}
