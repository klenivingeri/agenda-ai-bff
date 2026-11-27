import { MODOS_CONFIRMACAO, NOTIFICACOES_EQUIPE, type ModoConfirmacao, type NotificacaoEquipe } from '../../../../shared/contracts.ts'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

const ROTULO_DO_MODO: Record<ModoConfirmacao, string> = { AUTO: 'Automática', MANUAL: 'Manual (a equipe aceita)' }
const ROTULO_DA_NOTIFICACAO: Record<NotificacaoEquipe, string> = { TODOS: 'Todos os agendamentos', PRECISA_CONFIRMAR_CONTATO: 'Só quando precisa confirmar o contato' }

function SelecaoDoModo({ campos, mudar }: PropsDaAba) {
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

function SelecaoDosAvisos({ campos, mudar }: PropsDaAba) {
  return (
    <CampoDeSelecao rotulo="Avisos de agendamento para a equipe" dica="Quando a equipe é avisada de um novo agendamento." value={campos.notificacoes} onChange={(e) => mudar({ notificacoes: e.target.value as NotificacaoEquipe })}>
      {NOTIFICACOES_EQUIPE.map((opcao) => (
        <option key={opcao} value={opcao}>
          {ROTULO_DA_NOTIFICACAO[opcao]}
        </option>
      ))}
    </CampoDeSelecao>
  )
}

/** Confirmação do agendamento, prazo de liberação e avisos para a equipe (docs/explore.md, 2.5 e 2.6). Parte da aba Agenda. */
export function BlocoDaConfirmacao(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <>
      <SelecaoDoModo {...props} />
      <CampoDeTexto rotulo="Prazo para liberar horário sem confirmação (min)" dica="Se o agendamento não for confirmado nesse prazo, o horário volta a ficar livre. 0 = nunca é liberado sozinho." inputMode="numeric" value={campos.prazoLiberacaoMin} onChange={(e) => mudar({ prazoLiberacaoMin: e.target.value })} />
      <SelecaoDosAvisos {...props} />
    </>
  )
}
