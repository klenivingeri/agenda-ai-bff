import { useState, type ReactNode } from 'react'
import { BarChart3, Eye, EyeOff } from 'lucide-react'
import type { EstatisticasDeServicosDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { resumoDoPeriodo, type ResumoDoPeriodo } from '@/lib/estatisticasDeServicos.ts'
import { moverPeriodo, periodoDaFrequencia, type PeriodoDaFrequencia, type VisaoDaFrequencia } from '@/lib/frequenciaDeServicos.ts'
import { FrequenciaDeServicos } from './FrequenciaDeServicos.tsx'
import { PizzaDeServicos } from './PizzaDeServicos.tsx'
import { RankingDeServicos, valorOuMascara } from './RankingDeServicos.tsx'
import { SeletorDoPeriodo } from './SeletorDoPeriodo.tsx'

function Bloco({ titulo, acao, children }: { titulo: string; acao?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-neutro-500">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  )
}

/** Mês fechado há mais de alguns meses: só o total do mês foi guardado, não o dia a dia. */
function AvisoSemDetalhe() {
  return (
    <Card>
      <p className="text-sm text-neutro-500">O detalhe por dia fica guardado só nos últimos meses. Deste mês em diante para trás, veja o total abaixo ou a visão por ano.</p>
    </Card>
  )
}

/** Mostra ou esconde os valores em reais (começam escondidos). */
function BotaoDoOlho({ visivel, aoAlternar }: { visivel: boolean; aoAlternar: () => void }) {
  const Icone = visivel ? EyeOff : Eye
  return (
    <Button variante="fantasma" tamanho="icone" aria-label={visivel ? 'Ocultar valores' : 'Mostrar valores'} aria-pressed={visivel} onClick={aoAlternar}>
      <Icone aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}

/** Pizza e ranking do período; sem atendimento nele, só o aviso (a frequência acima continua à vista). */
function ResumoDosServicos({ resumo }: { resumo: ResumoDoPeriodo }) {
  const [valorVisivel, definirValorVisivel] = useState(false)
  if (resumo.total === 0) {
    return <EmptyState icone={BarChart3} titulo="Nenhum atendimento neste período" descricao="Use as setas ou troque entre semana, mês e ano para ver outro período." />
  }
  return (
    <>
      <Bloco titulo="Distribuição dos atendimentos">
        <PizzaDeServicos ranking={resumo.ranking} total={resumo.total} />
      </Bloco>
      <Bloco titulo={`Ranking dos serviços · ${valorOuMascara(resumo.receita, valorVisivel)} no período`} acao={<BotaoDoOlho visivel={valorVisivel} aoAlternar={() => definirValorVisivel(!valorVisivel)} />}>
        <RankingDeServicos ranking={resumo.ranking} valorVisivel={valorVisivel} />
      </Bloco>
    </>
  )
}

/** Primeiro dia a que a visão pode voltar: dia e semana precisam do detalhe por dia; mês e ano também andam pelos meses já resumidos. */
function limiteDaVisao(visao: VisaoDaFrequencia, { desde, desdeDoDetalhe }: EstatisticasDeServicosDto): string {
  return visao === 'dia' || visao === 'semana' ? desdeDoDetalhe : desde
}

interface BlocoDaFrequenciaProps {
  visao: VisaoDaFrequencia
  periodo: PeriodoDaFrequencia
  desdeDoDetalhe: string
}

/** Barras do período; no dia não há o que comparar, e num mês sem detalhe por dia só o aviso. */
function BlocoDaFrequencia({ visao, periodo, desdeDoDetalhe }: BlocoDaFrequenciaProps) {
  if (visao === 'dia') return null
  const semDetalhe = visao === 'mes' && periodo.inicio < desdeDoDetalhe
  return <Bloco titulo="Frequência de atendimentos">{semDetalhe ? <AvisoSemDetalhe /> : <FrequenciaDeServicos barras={periodo.barras} />}</Bloco>
}

const VISOES_DOS_SERVICOS: readonly VisaoDaFrequencia[] = ['semana', 'mes', 'ano']

interface PainelDeEstatisticasProps {
  estatisticas: EstatisticasDeServicosDto
  /** Visões oferecidas; a primeira é a que abre. */
  visoes?: readonly VisaoDaFrequencia[]
}

/**
 * Estatísticas do período escolhido (dia, semana de domingo a sábado, mês ou ano). Abre em hoje; as setas vão
 * até o início dos dados e até hoje. Pizza, frequência e ranking mostram o mesmo período. Só os últimos meses têm
 * detalhe por dia: um mês mais antigo mostra o resumo, sem as barras diárias.
 */
export function PainelDeEstatisticas({ estatisticas, visoes = VISOES_DOS_SERVICOS }: PainelDeEstatisticasProps) {
  const { dias, meses, servicos, hoje, desdeDoDetalhe } = estatisticas
  const [visao, definirVisao] = useState<VisaoDaFrequencia>(visoes[0] ?? 'semana')
  const [ancora, definirAncora] = useState(hoje)
  const periodo = periodoDaFrequencia(dias, meses, visao, ancora, hoje)
  const escolherVisao = (nova: VisaoDaFrequencia): void => {
    definirVisao(nova)
    if (ancora < limiteDaVisao(nova, estatisticas)) definirAncora(limiteDaVisao(nova, estatisticas))
  }

  return (
    <div className="space-y-6">
      <SeletorDoPeriodo visoes={visoes} visao={visao} titulo={periodo.titulo} podeVoltar={periodo.inicio > limiteDaVisao(visao, estatisticas)} podeAvancar={periodo.fim < hoje} aoMudarVisao={escolherVisao} aoMover={(passo) => definirAncora(moverPeriodo(ancora, visao, passo))} />
      <BlocoDaFrequencia visao={visao} periodo={periodo} desdeDoDetalhe={desdeDoDetalhe} />
      <ResumoDosServicos resumo={resumoDoPeriodo(dias, meses, servicos, periodo.inicio, periodo.fim)} />
    </div>
  )
}
