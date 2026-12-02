import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarX } from 'lucide-react'
import type { AgendamentoDto, PerfilClienteDto } from '../../../shared/contracts.ts'
import { classesDoBotao } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { listarMeusAgendamentos } from '@/services/agendamentoService.ts'
import { buscarPerfil } from '@/services/contaService.ts'
import { useSite } from '@/site/siteContext.ts'
import { CartaoDoAgendamento } from './agendamento/CartaoDoAgendamento.tsx'
import { separarAgendamentos } from './agendamento/statusDoAgendamento.ts'
import { DadosDoPerfil, SeloDeContato } from './meus/DadosDoPerfil.tsx'
import { BotaoEntrar, RodapeDaConta } from './meus/RodapeDaConta.tsx'

const ABAS = [
  { id: 'proximos', rotulo: 'Próximos' },
  { id: 'historico', rotulo: 'Histórico' },
] as const

function ListaVazia({ proximos }: { proximos: boolean }) {
  return (
    <EmptyState
      icone={CalendarX}
      titulo={proximos ? 'Você ainda não tem agendamentos' : 'Nada no histórico ainda'}
      acao={proximos ? <Link to="/" className={classesDoBotao()}>Agendar</Link> : undefined}
    />
  )
}

function ListaDeAgendamentos({ lista, proximos }: { lista: AgendamentoDto[]; proximos: boolean }) {
  const { fusoHorario } = useSite().site.configuracao
  if (lista.length === 0) return <ListaVazia proximos={proximos} />

  return lista.map((agendamento) => (
    <CartaoDoAgendamento
      key={agendamento.codigo}
      agendamento={agendamento}
      fuso={fusoHorario}
      acoes={<Link to={`/agendamento/${agendamento.codigo}`} className={classesDoBotao('secundario', 'normal', 'w-full')}>Ver detalhes</Link>}
    />
  ))
}

/** Perfil (selo, nome, WhatsApp) no topo; se não carregar, a página segue sem ele. */
function TopoDoPerfil({ carregando, perfil }: { carregando: boolean; perfil: PerfilClienteDto | null }) {
  if (carregando) return <Skeleton className="h-32" />
  return perfil && <DadosDoPerfil perfil={perfil} />
}

/** Topo: o botão de entrar (só sem conta) acima do título, e o selo de contato verificado. */
function Cabecalho({ perfil }: { perfil: PerfilClienteDto | null }) {
  return (
    <>
      <BotaoEntrar semConta={perfil?.conta === null} />
      <PageHeader titulo="Meus agendamentos" acoes={perfil?.verificado ? <SeloDeContato /> : undefined} />
    </>
  )
}

/** Meus agendamentos (docs/explore.md, 8.3): perfil, Próximos e Histórico, só os deste navegador. */
export function MeusAgendamentos() {
  const { estado, tentarDeNovo } = useRecurso(listarMeusAgendamentos)
  const { estado: estadoDoPerfil } = useRecurso(buscarPerfil)
  const perfil = estadoDoPerfil.situacao === 'pronto' ? estadoDoPerfil.dados : null
  const [aba, definirAba] = useState<string>('proximos')
  const separados = useMemo(() => (estado.situacao === 'pronto' ? separarAgendamentos(estado.dados, new Date()) : null), [estado])

  return (
    <>
      <Cabecalho perfil={perfil} />
      <div className="mx-auto max-w-xl space-y-4">
        <TopoDoPerfil carregando={estadoDoPerfil.situacao === 'carregando'} perfil={perfil} />
        <PillTabs abas={ABAS} ativa={aba} aoMudar={definirAba} rotulo="Agendamentos" />
        {estado.situacao === 'carregando' && <Skeleton className="h-48" />}
        {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
        {separados && <ListaDeAgendamentos lista={aba === 'proximos' ? separados.proximos : separados.historico} proximos={aba === 'proximos'} />}
        {perfil && <RodapeDaConta temConta={perfil.conta !== null} />}
      </div>
    </>
  )
}
