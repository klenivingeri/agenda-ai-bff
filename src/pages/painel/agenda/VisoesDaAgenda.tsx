import { useState, type ReactNode } from 'react'
import { CalendarOff, Plus } from 'lucide-react'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { papelPodeAgendarPeloPainel } from '../../../../shared/permissoes.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import { cn } from '@/lib/cn.ts'
import { descreverDia, descreverDiaCurto, rotuloDoDia } from '@/lib/dias.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { BotaoDaForma } from './BotaoDaForma.tsx'
import { BotaoDosCancelados } from './BotaoDosCancelados.tsx'
import { CalendarioDoMes } from './CalendarioDoMes.tsx'
import { GradeDoDia } from './GradeDoDia.tsx'
import { ItemDaAgenda } from './ItemDaAgenda.tsx'
import { ModalDeAgendamentoDaEquipe } from './ModalDeAgendamentoDaEquipe.tsx'
import { agruparPorDia, contarDoDia, estaPendente, somarDiasDaData, type FormaDaAgenda, type VisaoDaAgenda } from './periodoDaAgenda.ts'

export interface VisaoProps {
  visao: VisaoDaAgenda
  /** Dia e Semana desenham o dia em grade de horas ou em cartões; o Mês é sempre em cartões. */
  forma: FormaDaAgenda
  aoMudarForma: (forma: FormaDaAgenda) => void
  agendamentos: AgendamentoPainelDto[]
  /** Primeiro dia e quantidade de dias que foram pedidos. */
  periodo: { data: string; dias: number }
  fuso: string
  hoje: string
  /** Quantos dias o site oferece, contando hoje: o calendário do Mês esmaece os dias seguintes. */
  diasParaAgendar: number
  /** Pendências do painel, mostradas no primeiro dia da tela; `null` quando o painel não informa. */
  pendentes: number | null
  /** O nome de quem atende só aparece nos cartões quando a barbearia deixa o cliente escolher o barbeiro (sem escolha, a informação não ajuda). */
  mostrarBarbeiro: boolean
  /** Os cancelados estão escondidos da tela (a lista já chega filtrada); o botão mostra e esconde. */
  ocultarCancelados: boolean
  aoAlternarCancelados: () => void
  /** Todos os cancelados do período (já sem os de outro barbeiro, se há filtro), escondidos ou não: dão o número do círculo de cada dia. */
  cancelados: AgendamentoPainelDto[]
  aoAbrir: (codigo: string) => void
  /** Recarrega a agenda depois de criar agendamentos pelo painel. */
  aoAlterar: () => Promise<void>
}

function Pendencias({ pendentes }: { pendentes: number }) {
  return <Badge variante="alerta">{pendentes} para confirmar</Badge>
}

/** Título do dia à esquerda; à direita, o resumo de pendências e, na ponta, os botões (`acao`). */
function CabecalhoDoDia({ data, hoje, pendentes, acao }: { data: string; hoje: string; pendentes: number | null; acao?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h3 className={cn('text-sm font-bold first-letter:uppercase', data === hoje ? 'text-brand-default' : 'text-text-default')}>
        {data === hoje ? 'Hoje · ' : ''}{descreverDiaCurto(data)}
      </h3>
      <div className="flex items-center gap-2">
        {pendentes !== null && pendentes > 0 && <Pendencias pendentes={pendentes} />}
        {acao}
      </div>
    </div>
  )
}

interface DiaDaAgendaProps {
  data: string
  itens: AgendamentoPainelDto[]
  visao: VisaoProps
  /** Pendências deste dia na tela (só o primeiro mostra); `null` esconde. */
  pendentes: number | null
}

/** Os botões do dia: trocar entre grade e lista e, só se o dia tem cancelados (escondidos ou não), esconder ou mostrar os cancelados. */
function ControlesDoDia({ visao, data }: { visao: VisaoProps; data: string }) {
  const temCancelados = contarDoDia(visao.cancelados, data, visao.fuso) > 0
  return (
    <div className="flex items-center">
      {temCancelados && <BotaoDosCancelados ocultando={visao.ocultarCancelados} aoAlternar={visao.aoAlternarCancelados} />}
      <BotaoDaForma forma={visao.forma} aoMudar={visao.aoMudarForma} />
    </div>
  )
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
function DiaDaAgenda({ data, itens, visao, pendentes }: DiaDaAgendaProps) {
  return (
    <section>
      <CabecalhoDoDia data={data} hoje={visao.hoje} pendentes={pendentes} acao={<ControlesDoDia visao={visao} data={data} />} />
      {visao.forma === 'grade' ? <GradeDoDia key={data} data={data} itens={itens} fuso={visao.fuso} aoAbrir={visao.aoAbrir} /> : <CartoesDoDia itens={itens} visao={visao} />}
    </section>
  )
}

/** Agendamentos de um dia "AAAA-MM-DD" (no fuso da barbearia). */
function doDia(visao: VisaoProps, data: string): AgendamentoPainelDto[] {
  return agruparPorDia(visao.agendamentos, visao.fuso).find(([dia]) => dia === data)?.[1] ?? []
}

/** O dia aberto pelo calendário do Mês: o mesmo conteúdo da visão Dia (grade ou cartões), numa janela. */
function ModalDoDia({ data, itens, visao, aoFechar }: DiaDaAgendaProps & { aoFechar: () => void }) {
  const { papel } = useUsuarioLogado()
  const [agendando, definirAgendando] = useState(false)

  return (
    <Modal titulo={descreverDia(data)} aoFechar={aoFechar}>
      <div className="mb-2 flex items-center justify-between gap-2">
        {papelPodeAgendarPeloPainel(papel) ? <Button variante="secundario" onClick={() => definirAgendando(true)}><Plus aria-hidden="true" className="h-4 w-4" />Agendar neste dia</Button> : <span />}
        <ControlesDoDia visao={visao} data={data} />
      </div>
      {agendando && <ModalDeAgendamentoDaEquipe data={data} aoFechar={() => definirAgendando(false)} aoCriar={visao.aoAlterar} />}
      {visao.forma === 'grade' ? <GradeDoDia key={data} data={data} itens={itens} fuso={visao.fuso} aoAbrir={visao.aoAbrir} /> : <CartoesDoDia itens={itens} visao={visao} />}
    </Modal>
  )
}

/** Mês: calendário com os dias que têm agendamento; tocar num deles abre o dia, como na visão Dia. */
function Mes(visao: VisaoProps) {
  const { papel } = useUsuarioLogado()
  const [escolhido, escolher] = useState<string | null>(null)
  const [agendandoEm, agendarEm] = useState<string | null>(null)
  const porDia = new Map(agruparPorDia(visao.agendamentos, visao.fuso))

  return (
    <div className="space-y-3">
      {visao.pendentes !== null && <div className="flex justify-end"><Pendencias pendentes={visao.pendentes} /></div>}
      <CalendarioDoMes primeiroDia={visao.periodo.data} dias={visao.periodo.dias} hoje={visao.hoje} ultimoDiaAgendavel={somarDiasDaData(visao.hoje, visao.diasParaAgendar - 1)} porDia={porDia} aoEscolher={escolher} aoAgendar={papelPodeAgendarPeloPainel(papel) ? agendarEm : undefined} />
      {agendandoEm && <ModalDeAgendamentoDaEquipe data={agendandoEm} aoFechar={() => agendarEm(null)} aoCriar={visao.aoAlterar} />}
      {escolhido && <ModalDoDia data={escolhido} itens={porDia.get(escolhido) ?? []} visao={visao} pendentes={null} aoFechar={() => escolher(null)} />}
    </div>
  )
}

/** Dia escolhido na semana: o de hoje se estiver nela, senão o primeiro. */
function diaInicial({ periodo, hoje }: VisaoProps): string {
  const dias = Array.from({ length: periodo.dias }, (_, i) => somarDiasDaData(periodo.data, i))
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
  const dias = Array.from({ length: visao.periodo.dias }, (_, i) => somarDiasDaData(visao.periodo.data, i))
  const ativo = escolhido !== null && dias.includes(escolhido) ? escolhido : diaInicial(visao)
  const pendentes = diasComPendencia(visao)
  const abas = dias.map((data, i) => ({ id: data, rotulo: rotuloDoDia(data, data === visao.hoje ? 0 : i + 2), aviso: pendentes.has(data) ? 'tem agendamento para confirmar' : undefined }))

  return (
    <div className="space-y-4">
      <PillTabs abas={abas} ativa={ativo} aoMudar={escolher} rotulo="Dias da semana" />
      <DiaDaAgenda data={ativo} itens={doDia(visao, ativo)} visao={visao} pendentes={visao.pendentes} />
    </div>
  )
}

export function ConteudoDaAgenda(visao: VisaoProps) {
  if (visao.visao === 'dia') return <DiaDaAgenda data={visao.periodo.data} itens={doDia(visao, visao.periodo.data)} visao={visao} pendentes={visao.pendentes} />
  return visao.visao === 'semana' ? <Semana {...visao} /> : <Mes {...visao} />
}
