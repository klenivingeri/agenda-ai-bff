import { MODOS_CONFIRMACAO, type ModoConfirmacao } from '../../../../shared/contracts.ts'
import { CampoDeSelecao } from '@/components/ui/Field.tsx'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

const ROTULO_DO_MODO: Record<ModoConfirmacao, string> = { AUTO: 'Automática', MANUAL: 'Manual (a equipe aceita)' }

/** Confirmação do agendamento (docs/explore.md, 2.5). Parte da aba Agenda. */
export function BlocoDaConfirmacao({ campos, mudar }: PropsDaAba) {
  return (
    <CampoDeSelecao rotulo="Confirmação do agendamento" dica="Automática: o agendamento já nasce confirmado. Manual: a equipe precisa aceitar cada pedido." value={campos.modoConfirmacao} onChange={(e) => mudar({ modoConfirmacao: e.target.value as ModoConfirmacao })}>
      {MODOS_CONFIRMACAO.map((modo) => (
        <option key={modo} value={modo}>
          {ROTULO_DO_MODO[modo]}
        </option>
      ))}
    </CampoDeSelecao>
  )
}
