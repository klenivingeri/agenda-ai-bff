import { CalendarX } from 'lucide-react'
import { Button, classesDoBotao } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { linkDoWhatsapp } from '@/lib/whatsapp.ts'

interface DiaSemHorariosProps {
  /** A barbearia (ou o barbeiro escolhido) não atende neste dia da semana. */
  fechado: boolean
  /** Atalho para o próximo dia com vaga; `null` quando os dias seguintes também estão cheios. */
  proximoDia: { rotulo: string; aoIr: () => void } | null
}

/** Dia sem horários (docs/explore.md, 8.6): diz se é dia fechado ou lotado e leva ao próximo dia com vaga. */
export function DiaSemHorarios({ fechado, proximoDia }: DiaSemHorariosProps) {
  return (
    <EmptyState
      icone={CalendarX}
      titulo={fechado ? 'Fechado neste dia' : 'Sem horários neste dia'}
      acao={proximoDia && <Button variante="secundario" onClick={proximoDia.aoIr}>Ver {proximoDia.rotulo}</Button>}
    />
  )
}

/** Nenhum horário nos 7 dias: oferece falar com a barbearia no WhatsApp, se o número estiver configurado. */
export function SemanaSemHorarios({ whatsapp }: { whatsapp: string }) {
  const link = linkDoWhatsapp(whatsapp, 'Olá! Não encontrei horário livre no site. Poderiam me ajudar?')

  return (
    <EmptyState
      icone={CalendarX}
      titulo="Sem horários nesta semana"
      descricao="Tente outros serviços, outro barbeiro ou volte mais tarde."
      acao={link && <a href={link} target="_blank" rel="noopener noreferrer" className={classesDoBotao('secundario')}>Falar no WhatsApp</a>}
    />
  )
}
