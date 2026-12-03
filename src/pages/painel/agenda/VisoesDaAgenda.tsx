import { useState, type ReactNode } from 'react'
import { CalendarOff, CalendarPlus } from 'lucide-react'
import { somarDias } from '../../../../shared/calendario.ts'
import type { AgendamentoPainelDto, HorarioSemanalDto } from '../../../../shared/contracts.ts'
import { papelPodeAgendarPeloPainel } from '../../../../shared/permissoes.ts'
import { bloquearHorario, desbloquearHorario } from '@/services/agendaService.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { cn } from '@/lib/cn.ts'
import { descreverDia, descreverDiaCurto } from '@/lib/dias.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { AjustesDaAgenda } from './AjustesDaAgenda.tsx'
import { BotaoDosCancelados } from './BotaoDosCancelados.tsx'
import { CalendarioDoMes } from './CalendarioDoMes.tsx'
import { DiasDaSemana } from './DiasDaSemana.tsx'
import { useSite } from '@/site/siteContext.ts'
import { GradeDoDia } from './GradeDoDia.tsx'
import { expedienteDaBarbearia } from './gradeDaAgenda.ts'
import { ItemDaAgenda } from './ItemDaAgenda.tsx'
import { ModalDeAgendamentoDaEquipe } from './ModalDeAgendamentoDaEquipe.tsx'
import type { AjustesDaGrade } from './ajustesDaGrade.ts'
import { agruparPorDia, contarDoDia, estaPendente, type FormaDaAgenda, type VisaoDaAgenda } from './periodoDaAgenda.ts'

interface VisaoProps {
  visao: VisaoDaAgenda
  /** Dia e Semana desenham o dia em grade de horas ou em cartões; o Mês é sempre em cartões. */
  forma: FormaDaAgenda
  aoMudarForma: (forma: FormaDaAgenda) => void
  /** O que a grade exibe (linha do tempo, régua, bloqueador). */
  ajustes: AjustesDaGrade
  aoMudarAjustes: (ajustes: AjustesDaGrade) => void
  agendamentos: AgendamentoPainelDto[]
  /** Horários bloqueados pela equipe (já sem os de outro barbeiro, se há filtro): só a grade do dia os mostra. */
  bloqueios: AgendamentoPainelDto[]
  /** Barbeiro escolhido no filtro; nulo = todos (o bloqueio vale para quem está logado). */
  barbeiroId: string | null
  /** Primeiro dia e quantidade de dias que foram pedidos. */
  periodo: { data: string; dias: number }
  fuso: string
  hoje: string
  /** Quantos dias o site oferece, contando hoje: o calendário do Mês esmaece os dias seguintes. */
  diasParaAgendar: number
  /** O nome de quem atende só aparece nos cartões quando a barbearia deixa o cliente escolher o barbeiro (sem escolha, a informação não ajuda). */
  mostrarBarbeiro: boolean
  /** Os cancelados estão escondidos da tela (a lista já chega filtrada); o botão mostra e esconde. */
  ocultarCancelados: boolean
  aoAlternarCancelados: () => void
  /** Todos os cancelados do período (já sem os de outro barbeiro, se há filtro), escondidos ou não: dão o número do círculo de cada dia. */
  cancelados: AgendamentoPainelDto[]
  aoAbrir: (codigo: string) => void
  /** Horário semanal de quem está logado: a grade marca o almoço dele. */
  meusHorarios: HorarioSemanalDto[]
  /** Recarrega a agenda depois de criar agendamentos pelo painel. */
  aoAlterar: () => Promise<void>
}

function Pendencias({ pendentes }: { pendentes: number }) {
  return <span role="status"><Badge variante="alerta">{pendentes} para confirmar</Badge></span>
}

/** Título do dia à esquerda; à direita, quantos do dia esperam confirmação (some se nenhum) e, na ponta, os botões (`acao`). */
function CabecalhoDoDia({ data, hoje, pendentes, acao }: { data: string; hoje: string; pendentes: number; acao?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className={cn('min-w-0 truncate text-sm font-bold first-letter:uppercase sm:text-base', data === hoje ? 'text-brand-default' : 'text-text-default')}>
        {data === hoje ? 'Hoje · ' : ''}{descreverDiaCurto(data)}
      </h3>
      <div className="flex items-center gap-2">
        {pendentes > 0 && <Pendencias pendentes={pendentes} />}
        {acao}
      </div>
    </div>
  )
}

interface DiaDaAgendaProps {
  data: string
  itens: AgendamentoPainelDto[]
  visao: VisaoProps
}

/** Botão de ícone "Agendar" do dia e o formulário que ele abre; só aparece para quem pode agendar pelo painel. */
function AgendarNoDia({ data, visao, rotulo = 'Agendar' }: { data: string; visao: VisaoProps; rotulo?: string }) {
  const { papel } = useUsuarioLogado()
  const [agendando, definirAgendando] = useState(false)
  if (!papelPodeAgendarPeloPainel(papel)) return null
  return (
    <>
      <Button variante="fantasma" tamanho="icone" aria-label={rotulo} title={rotulo} onClick={() => definirAgendando(true)}><CalendarPlus aria-hidden="true" className="h-5 w-5" /></Button>
      {agendando && <ModalDeAgendamentoDaEquipe data={data} aoFechar={() => definirAgendando(false)} aoCriar={visao.aoAlterar} />}
    </>
  )
}

/**
 * Bloquear e desbloquear horas da grade. Sem barbeiro escolhido no filtro o bloqueio vale para quem está logado, então só
 * quem atende (tem horário) o oferece. Cada chamada só resolve depois de recarregar a agenda.
 */
function bloqueiosDaGrade(data: string, visao: VisaoProps) {
  if (visao.barbeiroId === null && visao.meusHorarios.length === 0) return { bloqueios: doDia(visao, data, visao.bloqueios) }
  const pedido = (hora: string) => ({ data, hora, ...(visao.barbeiroId === null ? {} : { barbeiroId: visao.barbeiroId }) })
  return {
    bloqueios: doDia(visao, data, visao.bloqueios),
    aoBloquear: async (hora: string) => { await bloquearHorario(pedido(hora)); await visao.aoAlterar() },
    aoDesbloquear: async (codigo: string) => { await desbloquearHorario(codigo); await visao.aoAlterar() },
  }
}

/** A grade do dia; para quem pode agendar pelo painel, tocar num espaço vazio abre o formulário com o dia e o horário tocados. */
function GradeAgendavel({ data, itens, visao }: DiaDaAgendaProps) {
  const { papel } = useUsuarioLogado()
  const [hora, escolherHora] = useState<string | null>(null)
  const podeAgendar = papelPodeAgendarPeloPainel(papel)
  const bloqueio = bloqueiosDaGrade(data, visao)
  const { site } = useSite()
  const expediente = expedienteDaBarbearia(site.configuracao.funcionamento, data)
  return (
    <>
      <GradeDoDia key={data} data={data} itens={itens} fuso={visao.fuso} aoAbrir={visao.aoAbrir} aoAgendarEm={podeAgendar ? escolherHora : undefined} meusHorarios={visao.meusHorarios} expediente={expediente} ajustes={visao.ajustes} {...bloqueio} />
      {hora && <ModalDeAgendamentoDaEquipe data={data} hora={hora} aoFechar={() => escolherHora(null)} aoCriar={visao.aoAlterar} />}
    </>
  )
}

/** Esconder ou mostrar os cancelados; só existe se o dia tem cancelados (escondidos ou não). Fica à esquerda do "Agendar". */
function CanceladosDoDia({ visao, data }: { visao: VisaoProps; data: string }) {
  if (contarDoDia(visao.cancelados, data, visao.fuso) === 0) return null
  return <BotaoDosCancelados ocultando={visao.ocultarCancelados} aoAlternar={visao.aoAlternarCancelados} />
}

/** Os agendamentos do dia em cartões, um abaixo do outro. */
function CartoesDoDia({ itens, visao }: { itens: AgendamentoPainelDto[]; visao: VisaoProps }) {
  if (itens.length === 0) return <EmptyState icone={CalendarOff} titulo="Nenhum agendamento neste dia" />
  return (
    <div className="space-y-2">
      {itens.map((agendamento) => (
        <ItemDaAgenda key={agendamento.codigo} agendamento={agendamento} fuso={visao.fuso} mostrarBarbeiro={visao.mostrarBarbeiro} aoAbrir={() => visao.aoAbrir(agendamento.codigo)} />
      ))}
    </div>
  )
}

/** Um dia da agenda: título com a data e os agendamentos do dia, na grade de horas ou em cartões. É o que Dia e Semana mostram. */
function DiaDaAgenda({ data, itens, visao }: DiaDaAgendaProps) {
  return (
    <section>
      <CabecalhoDoDia data={data} hoje={visao.hoje} pendentes={itens.filter(estaPendente).length} acao={<><CanceladosDoDia visao={visao} data={data} /><AgendarNoDia data={data} visao={visao} /><AjustesDaAgenda forma={visao.forma} aoMudarForma={visao.aoMudarForma} ajustes={visao.ajustes} aoMudarAjustes={visao.aoMudarAjustes} /></>} />
      {visao.forma === 'grade' ? <GradeAgendavel data={data} itens={itens} visao={visao} /> : <CartoesDoDia itens={itens} visao={visao} />}
    </section>
  )
}

/** Agendamentos de um dia "AAAA-MM-DD" (no fuso da barbearia). */
function doDia(visao: VisaoProps, data: string, lista: AgendamentoPainelDto[] = visao.agendamentos): AgendamentoPainelDto[] {
  return agruparPorDia(lista, visao.fuso).find(([dia]) => dia === data)?.[1] ?? []
}

/** O dia aberto pelo calendário do Mês: o mesmo conteúdo da visão Dia (grade ou cartões), numa janela. */
function ModalDoDia({ data, itens, visao, aoFechar }: DiaDaAgendaProps & { aoFechar: () => void }) {
  return (
    <Modal deCima titulo={descreverDia(data)} aoFechar={aoFechar}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center">
          <CanceladosDoDia visao={visao} data={data} />
          <AgendarNoDia data={data} visao={visao} rotulo="Agendar neste dia" />
        </div>
        <AjustesDaAgenda forma={visao.forma} aoMudarForma={visao.aoMudarForma} ajustes={visao.ajustes} aoMudarAjustes={visao.aoMudarAjustes} />
      </div>
      {visao.forma === 'grade' ? <GradeAgendavel data={data} itens={itens} visao={visao} /> : <CartoesDoDia itens={itens} visao={visao} />}
    </Modal>
  )
}

/** Mês: calendário com os dias que têm agendamento; tocar num deles abre o dia, como na visão Dia. */
function Mes(visao: VisaoProps) {
  const { papel } = useUsuarioLogado()
  const [escolhido, escolher] = useState<string | null>(null)
  const [agendandoEm, agendarEm] = useState<string | null>(null)
  const porDia = new Map(agruparPorDia(visao.agendamentos, visao.fuso))
  const pendentesDoMes = visao.agendamentos.filter(estaPendente).length

  return (
    <div className="space-y-3">
      {pendentesDoMes > 0 && <div className="flex justify-end"><Pendencias pendentes={pendentesDoMes} /></div>}
      <CalendarioDoMes primeiroDia={visao.periodo.data} dias={visao.periodo.dias} hoje={visao.hoje} ultimoDiaAgendavel={somarDias(visao.hoje, visao.diasParaAgendar - 1)} porDia={porDia} aoEscolher={escolher} aoAgendar={papelPodeAgendarPeloPainel(papel) ? agendarEm : undefined} />
      {agendandoEm && <ModalDeAgendamentoDaEquipe data={agendandoEm} aoFechar={() => agendarEm(null)} aoCriar={visao.aoAlterar} />}
      {escolhido && <ModalDoDia data={escolhido} itens={porDia.get(escolhido) ?? []} visao={visao} aoFechar={() => escolher(null)} />}
    </div>
  )
}

/** Dia escolhido na semana: o de hoje se estiver nela, senão o primeiro. */
function diaInicial({ periodo, hoje }: VisaoProps): string {
  const dias = Array.from({ length: periodo.dias }, (_, i) => somarDias(periodo.data, i))
  return dias.includes(hoje) ? hoje : (dias[0] ?? periodo.data)
}

/** Dias ("AAAA-MM-DD") que têm agendamento esperando confirmação ou aprovação. */
function diasComPendencia(visao: VisaoProps): Set<string> {
  const grupos = agruparPorDia(visao.agendamentos, visao.fuso)
  return new Set(grupos.filter(([, itens]) => itens.some(estaPendente)).map(([dia]) => dia))
}

/** Semana: uma aba por dia (domingo a sábado); a aba mostra o dia do mesmo jeito que a visão Dia. */
function Semana(visao: VisaoProps) {
  const [escolhido, escolher] = useState<string | null>(null)
  const dias = Array.from({ length: visao.periodo.dias }, (_, i) => somarDias(visao.periodo.data, i))
  const ativo = escolhido !== null && dias.includes(escolhido) ? escolhido : diaInicial(visao)
  const pendentes = diasComPendencia(visao)
  const diasComAviso = dias.map((data) => ({ data, aviso: pendentes.has(data) ? 'tem agendamento para confirmar' : undefined }))

  return (
    <div className="space-y-4">
      <DiasDaSemana dias={diasComAviso} ativo={ativo} aoMudar={escolher} />
      <DiaDaAgenda data={ativo} itens={doDia(visao, ativo)} visao={visao} />
    </div>
  )
}

export function ConteudoDaAgenda(visao: VisaoProps) {
  if (visao.visao === 'dia') return <DiaDaAgenda data={visao.periodo.data} itens={doDia(visao, visao.periodo.data)} visao={visao} />
  return visao.visao === 'semana' ? <Semana {...visao} /> : <Mes {...visao} />
}
