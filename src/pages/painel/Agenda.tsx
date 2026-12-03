import { useCallback, useMemo, useState } from 'react'
import type { AgendaDoPainelDto, AgendamentoPainelDto } from '../../../shared/contracts.ts'
import { papelPodeAcessar, recebeAvisosDeAgendamento } from '../../../shared/permissoes.ts'
import { AvisoDeNotificacoes } from '@/components/AvisoDeNotificacoes.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { buscarAgenda } from '@/services/agendaService.ts'
import { storage } from '@/services/storageService.ts'
import { BarraDaAgenda, SeletorDeVisao } from './agenda/BarraDaAgenda.tsx'
import { lerAjustes, salvarAjustes, type AjustesDaGrade } from './agenda/ajustesDaGrade.ts'
import { lerForma, salvarForma } from './agenda/formaDaAgenda.ts'
import { useOcultarCancelados } from './agenda/ocultarCancelados.ts'
import { ModalDoAgendamento } from './agenda/ModalDoAgendamento.tsx'
import { aplicarAcaoNaAgenda, avisosDasVisoes, ehCancelado, filtrarCancelados, filtrarPorBarbeiro, moverData, periodoDaVisao, type FormaDaAgenda, type VisaoDaAgenda } from './agenda/periodoDaAgenda.ts'
import { ConteudoDaAgenda } from './agenda/VisoesDaAgenda.tsx'
import { ChecklistDePrimeirosPassos } from './primeirosPassos/ChecklistDePrimeirosPassos.tsx'
import { useRecursoDoPainelPorChave } from './useRecursoDoPainel.ts'

/** Data de hoje do aparelho só para a primeira busca; a tela passa a usar o `hoje` que o servidor devolve (fuso da barbearia). */
const hojeDoAparelho = (): string => new Date().toLocaleDateString('en-CA')

/** Forma do dia (grade ou lista), lembrada neste aparelho. */
function useForma(): [FormaDaAgenda, (nova: FormaDaAgenda) => void] {
  const [forma, definirFormaNaTela] = useState<FormaDaAgenda>(() => lerForma(storage))
  const definirForma = (nova: FormaDaAgenda) => {
    salvarForma(nova, storage)
    definirFormaNaTela(nova)
  }
  return [forma, definirForma]
}

/** O que a grade exibe, lembrado neste aparelho. */
function useAjustes(): [AjustesDaGrade, (novos: AjustesDaGrade) => void] {
  const [ajustes, definirAjustesNaTela] = useState<AjustesDaGrade>(() => lerAjustes(storage))
  const definirAjustes = (novos: AjustesDaGrade) => {
    salvarAjustes(novos, storage)
    definirAjustesNaTela(novos)
  }
  return [ajustes, definirAjustes]
}

/** Visão, forma, dia, filtro de barbeiro e agendamento aberto; e a carga da agenda do período escolhido. */
function useAgenda() {
  const [visao, definirVisaoNaTela] = useState<VisaoDaAgenda>('dia')
  const [forma, definirForma] = useForma()
  const [ajustes, definirAjustes] = useAjustes()
  const [data, definirData] = useState(hojeDoAparelho)
  const [barbeiroId, definirBarbeiroId] = useState<string | null>(null)
  const [aberto, definirAberto] = useState<string | null>(null)
  const periodo = periodoDaVisao(visao, data)
  const buscar = useCallback(() => buscarAgenda(periodo.data, periodo.dias), [periodo.data, periodo.dias])
  const recurso = useRecursoDoPainelPorChave(`${periodo.data}|${periodo.dias}`, buscar)
  const cancelados = useOcultarCancelados()
  const hoje = recurso.estado.situacao === 'pronto' ? recurso.estado.dados.hoje : hojeDoAparelho()
  /** Dia e Semana partem sempre de hoje (a Semana é hoje e os 6 dias seguintes); só o Mês anda por outros meses. */
  const definirVisao = (nova: VisaoDaAgenda) => {
    if (nova !== 'mes') definirData(hoje)
    definirVisaoNaTela(nova)
  }
  const andar = (sentido: -1 | 1) => definirData((atual) => moverData(visao, atual, sentido))
  return { visao, definirVisao, forma, definirForma, ajustes, definirAjustes, data, definirData, barbeiroId, definirBarbeiroId, aberto, definirAberto, periodo, andar, ...cancelados, ...recurso }
}

function EstadoDaCarga({ estado, aoTentarDeNovo }: { estado: ReturnType<typeof useAgenda>['estado']; aoTentarDeNovo: () => void }) {
  if (estado.situacao === 'carregando') return <Skeleton className="h-48" />
  return estado.situacao === 'erro' ? <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={aoTentarDeNovo} /> : null
}

function AgendaCarregada({ dados, agenda }: { dados: AgendaDoPainelDto; agenda: ReturnType<typeof useAgenda> }) {
  const doBarbeiro = useMemo(() => filtrarPorBarbeiro(dados.agendamentos, agenda.barbeiroId), [dados, agenda.barbeiroId])
  const bloqueios = useMemo(() => doBarbeiro.filter((item) => item.bloqueio), [doBarbeiro])
  const atendimentos = useMemo(() => doBarbeiro.filter((item) => !item.bloqueio), [doBarbeiro])
  const visiveis = useMemo(() => filtrarCancelados(atendimentos, agenda.ocultarCancelados), [atendimentos, agenda.ocultarCancelados])
  const cancelados = useMemo(() => atendimentos.filter(ehCancelado), [atendimentos])
  const aberto: AgendamentoPainelDto | undefined = dados.agendamentos.find((item) => item.codigo === agenda.aberto)
  const { fusoHorario: fuso, hoje, diasParaAgendar } = dados

  return (
    <>
      <ConteudoDaAgenda visao={agenda.visao} forma={agenda.forma} aoMudarForma={agenda.definirForma} ajustes={agenda.ajustes} aoMudarAjustes={agenda.definirAjustes} agendamentos={visiveis} bloqueios={bloqueios} barbeiroId={agenda.barbeiroId} periodo={agenda.periodo} fuso={fuso} hoje={hoje} diasParaAgendar={diasParaAgendar} mostrarBarbeiro={dados.barbeiros.length > 0} ocultarCancelados={agenda.ocultarCancelados} aoAlternarCancelados={agenda.alternarCancelados} cancelados={cancelados} aoAbrir={agenda.definirAberto} meusHorarios={dados.meusHorarios} aoAlterar={agenda.recarregar} />
      {aberto && <ModalDoAgendamento agendamento={aberto} fuso={fuso} aoFechar={() => agenda.definirAberto(null)} aoAlterado={agenda.recarregar} aoAgir={(resposta) => agenda.atualizar((atual) => aplicarAcaoNaAgenda(atual, resposta))} />}
    </>
  )
}

function ControlesDaAgenda({ agenda, dados }: { agenda: ReturnType<typeof useAgenda>; dados: AgendaDoPainelDto | null }) {
  return (
    <BarraDaAgenda
      visao={agenda.visao}
      data={agenda.data}
      aoAndar={agenda.andar}
      aoIrParaHoje={() => agenda.definirData(dados?.hoje ?? hojeDoAparelho())}
      barbeiros={dados?.barbeiros ?? []}
      barbeiroId={agenda.barbeiroId}
      aoMudarBarbeiro={agenda.definirBarbeiroId}
    />
  )
}

/** Agenda do painel (docs/explore.md, 8.3): Dia, Semana e Mês, filtro por barbeiro, pendências destacadas e o detalhe com as ações. */
export function Agenda() {
  const { papel, permissoes } = useUsuarioLogado()
  const agenda = useAgenda()
  const dados = agenda.estado.situacao === 'pronto' ? agenda.estado.dados : null

  return (
    <div className="space-y-4">
      {papelPodeAcessar(papel, 'configuracao') && <ChecklistDePrimeirosPassos />}
      {recebeAvisosDeAgendamento(papel, permissoes.recebeAvisos) && <AvisoDeNotificacoes para="equipe" />}
      <PageHeader titulo="Agenda" semQuebra acoes={<SeletorDeVisao visao={agenda.visao} aoMudar={agenda.definirVisao} avisos={avisosDasVisoes(dados?.diasComPendencia ?? [], dados?.hoje ?? hojeDoAparelho())} />} />
      <ControlesDaAgenda agenda={agenda} dados={dados} />
      <EstadoDaCarga estado={agenda.estado} aoTentarDeNovo={() => void agenda.tentarDeNovo()} />
      {dados && <AgendaCarregada dados={dados} agenda={agenda} />}
    </div>
  )
}
