import { useState } from 'react'
import { Settings } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import type { AjustesDaGrade } from './ajustesDaGrade.ts'
import type { FormaDaAgenda } from './periodoDaAgenda.ts'

const FORMAS = [
  { id: 'lista', rotulo: 'Lista' },
  { id: 'grade', rotulo: 'Grade' },
] as const

export interface AjustesDaAgendaProps {
  forma: FormaDaAgenda
  aoMudarForma: (forma: FormaDaAgenda) => void
  ajustes: AjustesDaGrade
  aoMudarAjustes: (ajustes: AjustesDaGrade) => void
}

/** Os três itens da grade; só aparecem quando o modo de visualização é a grade. */
function OpcoesDaGrade({ ajustes, aoMudarAjustes }: Pick<AjustesDaAgendaProps, 'ajustes' | 'aoMudarAjustes'>) {
  const alterar = (campo: keyof AjustesDaGrade) => (marcado: boolean) => aoMudarAjustes({ ...ajustes, [campo]: marcado })
  return (
    <div className="mt-4 border-t border-neutro-200 pt-3">
      <p className="mb-1 text-xs font-semibold uppercase text-neutro-500">Exibir</p>
      <Interruptor rotulo="Linha do tempo" descricao="Risco do minuto atual, na cor do tema" marcado={ajustes.linhaDoTempo} aoMudar={alterar('linhaDoTempo')} />
      <Interruptor rotulo="Régua" descricao="Minutos 15, 30 e 45 entre as horas" marcado={ajustes.regua} aoMudar={alterar('regua')} />
      <Interruptor rotulo="Bloqueador" descricao="Botão no canto que bloqueia o horário" marcado={ajustes.bloqueador} aoMudar={alterar('bloqueador')} />
    </div>
  )
}

function ModalDosAjustes({ aoFechar, ...props }: AjustesDaAgendaProps & { aoFechar: () => void }) {
  return (
    <Modal titulo="Ajustes da agenda" aoFechar={aoFechar}>
      <p className="text-xs font-semibold uppercase text-neutro-500">Modo de visualização</p>
      <PillTabs abas={FORMAS} ativa={props.forma} aoMudar={(id) => props.aoMudarForma(id as FormaDaAgenda)} rotulo="Modo de visualização" />
      {props.forma === 'grade' && <OpcoesDaGrade ajustes={props.ajustes} aoMudarAjustes={props.aoMudarAjustes} />}
    </Modal>
  )
}

/** Engrenagem que abre os ajustes da agenda: lista ou grade e, na grade, o que ela exibe. */
export function AjustesDaAgenda(props: AjustesDaAgendaProps) {
  const [aberto, definirAberto] = useState(false)
  return (
    <>
      <Button variante="fantasma" tamanho="icone" aria-label="Ajustes da agenda" title="Ajustes da agenda" onClick={() => definirAberto(true)}>
        <Settings aria-hidden="true" className="h-5 w-5" />
      </Button>
      {aberto && <ModalDosAjustes {...props} aoFechar={() => definirAberto(false)} />}
    </>
  )
}
