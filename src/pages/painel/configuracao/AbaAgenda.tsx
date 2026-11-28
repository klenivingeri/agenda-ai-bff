import { ESTILOS_HORARIOS, GRADES_MINUTOS, LIMITES_CONFIGURACAO, MODOS_AGENDA, type EstiloHorarios, type ModoAgenda } from '../../../../shared/contracts.ts'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import { Interruptor } from '@/components/ui/Interruptor.tsx'
import { Secao } from '@/components/ui/Secao.tsx'
import { BlocoDaConfirmacao } from './BlocoDaConfirmacao.tsx'
import type { PropsDaAba } from './useFormularioDaConfiguracao.ts'

const ROTULO_DO_ESTILO: Record<EstiloHorarios, string> = { REDONDO: 'Redondo (horários fechados na grade)', COMPACTO: 'Compacto (um colado no outro)' }
const ROTULO_DO_MODO: Record<ModoAgenda, string> = { FREE: 'Livre', SEQUENTIAL: 'Sequência' }

/** Grade só existe no estilo Redondo (docs/explore.md, 2.3.2). */
function CampoDaGrade({ campos, mudar }: PropsDaAba) {
  if (campos.estiloHorarios !== 'REDONDO') return null
  return (
    <CampoDeSelecao rotulo="Grade de horários" dica="De quantos em quantos minutos os horários começam. Ex.: 30 min = 9:00, 9:30, 10:00." value={campos.grade} onChange={(e) => mudar({ grade: e.target.value })}>
      {GRADES_MINUTOS.map((minutos) => (
        <option key={minutos} value={minutos}>
          {minutos} min
        </option>
      ))}
    </CampoDeSelecao>
  )
}

/** Janela só vale no modo Sequência (docs/explore.md, 2.3.5). */
function CampoDaJanela({ campos, mudar }: PropsDaAba) {
  if (campos.modoAgenda !== 'SEQUENTIAL') return null
  return (
    <CampoDeTexto rotulo="Janela da Sequência (horas)" dica="Quanto tempo depois do último atendimento o cliente pode marcar." inputMode="numeric" value={campos.janelaSequencia} onChange={(e) => mudar({ janelaSequencia: e.target.value })} />
  )
}

/** Estilo de horários e, no Redondo, a grade. */
function BlocoDosHorarios(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <>
      <CampoDeSelecao rotulo="Estilo de horários" dica="Redondo: horários cheios da grade. Compacto: cada atendimento começa logo após o anterior, sem buracos." value={campos.estiloHorarios} onChange={(e) => mudar({ estiloHorarios: e.target.value as EstiloHorarios })}>
        {ESTILOS_HORARIOS.map((estilo) => (
          <option key={estilo} value={estilo}>
            {ROTULO_DO_ESTILO[estilo]}
          </option>
        ))}
      </CampoDeSelecao>
      <CampoDaGrade {...props} />
    </>
  )
}

/** Modo da agenda e, na Sequência, a janela. */
function BlocoDoModo(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <>
      <CampoDeSelecao rotulo="Modo da agenda" dica="Livre: o cliente vê todos os horários vagos do dia. Sequência: só os horários perto de um atendimento já marcado, para não abrir buracos na agenda." value={campos.modoAgenda} onChange={(e) => mudar({ modoAgenda: e.target.value as ModoAgenda })}>
        {MODOS_AGENDA.map((modo) => (
          <option key={modo} value={modo}>
            {ROTULO_DO_MODO[modo]}
          </option>
        ))}
      </CampoDeSelecao>
      <CampoDaJanela {...props} />
    </>
  )
}

/** Como os horários são montados: estilo, grade e intervalo entre atendimentos. */
function SecaoDosHorarios(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <Secao titulo="Horários">
      <BlocoDosHorarios {...props} />
      <CampoDeTexto rotulo="Intervalo entre atendimentos (min)" dica={`0 a ${LIMITES_CONFIGURACAO.intervaloAtendimentoMaxMin}. 0 = sem intervalo.`} inputMode="numeric" value={campos.intervaloAtendimentoMin} onChange={(e) => mudar({ intervaloAtendimentoMin: e.target.value })} />
    </Secao>
  )
}

/** Quais horários o cliente enxerga: até quando e em que modo. */
function SecaoDaDisponibilidade(props: PropsDaAba) {
  const { campos, mudar } = props
  return (
    <Secao titulo="Disponibilidade">
      <CampoDeTexto rotulo="Dias à frente para agendar" dica={`Contando hoje: 7 = hoje e os 6 dias seguintes. 1 a ${LIMITES_CONFIGURACAO.diasParaAgendarMax}.`} inputMode="numeric" value={campos.diasParaAgendar} onChange={(e) => mudar({ diasParaAgendar: e.target.value })} />
      <BlocoDoModo {...props} />
    </Secao>
  )
}

/** O que o cliente pode fazer ao agendar: escolher o barbeiro, se precisa entrar com o Google e quantos agendamentos manter. */
function SecaoDoCliente({ campos, mudar }: PropsDaAba) {
  return (
    <Secao titulo="Regras para o cliente">
      <Interruptor rotulo="Cliente escolhe o barbeiro" descricao="Ligado: o cliente pode escolher o barbeiro ao agendar. Desligado: o horário é sempre com o barbeiro disponível." marcado={campos.clienteEscolheBarbeiro} aoMudar={(clienteEscolheBarbeiro) => mudar({ clienteEscolheBarbeiro })} />
      <Interruptor rotulo="Exigir login para agendar" descricao="Ligado: o cliente só agenda depois de entrar com a conta Google. Desligado: ele pode agendar sem entrar, e o login fica como opção na Home. Só vale se o login com Google estiver configurado para esta barbearia." marcado={campos.exigeLoginParaAgendar} aoMudar={(exigeLoginParaAgendar) => mudar({ exigeLoginParaAgendar })} />
      <CampoDeTexto rotulo="Limite de agendamentos ativos por cliente" dica={`1 a ${LIMITES_CONFIGURACAO.limiteAgendamentosAtivosMax}.`} inputMode="numeric" value={campos.limiteAgendamentosAtivos} onChange={(e) => mudar({ limiteAgendamentosAtivos: e.target.value })} />
    </Secao>
  )
}

/** Como os horários livres são calculados (docs/explore.md, 2.3) e como o agendamento é confirmado (2.5 e 2.6). */
export function AbaAgenda(props: PropsDaAba) {
  return (
    <div className="space-y-4">
      <SecaoDosHorarios {...props} />
      <SecaoDaDisponibilidade {...props} />
      <SecaoDoCliente {...props} />
      <Secao titulo="Confirmação">
        <BlocoDaConfirmacao {...props} />
      </Secao>
    </div>
  )
}
