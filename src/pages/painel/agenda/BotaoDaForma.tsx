import { CalendarClock, List } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import type { FormaDaAgenda } from './periodoDaAgenda.ts'

interface BotaoDaFormaProps {
  forma: FormaDaAgenda
  aoMudar: (forma: FormaDaAgenda) => void
}

/** Troca como o dia é desenhado (grade de horas ou lista de cartões); o ícone mostra a forma para a qual ele leva. */
export function BotaoDaForma({ forma, aoMudar }: BotaoDaFormaProps) {
  const paraLista = forma === 'grade'
  const Icone = paraLista ? List : CalendarClock
  return (
    <Button variante="fantasma" tamanho="icone" aria-label={paraLista ? 'Ver em lista' : 'Ver em grade'} onClick={() => aoMudar(paraLista ? 'lista' : 'grade')}>
      <Icone aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}
