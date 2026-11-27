import { ArrowLeft, UserX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import type { MembroAdminDto } from '../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'
import { buscarEquipe } from '@/services/equipeService.ts'
import { EstatisticasDoMembro } from './equipe/EstatisticasDoMembro.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

function VoltarParaEquipe() {
  return (
    <Link to="/painel/equipe" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand-default underline-offset-2 hover:underline">
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Equipe
    </Link>
  )
}

function ConteudoDoPerfil({ membro }: { membro: MembroAdminDto }) {
  return (
    <>
      <PageHeader titulo={membro.nome} descricao={membro.email} acoes={<VoltarParaEquipe />} />
      <div className="space-y-6">
        <Card className="flex flex-wrap items-center gap-2">
          <Badge variante="marca">{ROTULO_DO_PAPEL[membro.papel]}</Badge>
          {!membro.ativo && <Badge>Inativo</Badge>}
          {!membro.atende && <Badge>Não atende clientes</Badge>}
        </Card>
        <EstatisticasDoMembro key={membro.id} membroId={membro.id} />
      </div>
    </>
  )
}

/** Perfil de um funcionário para o admin: quem é e quanto atendeu por dia, semana e mês (base do que pagar a ele). */
export function PerfilDoMembro() {
  const { id = '' } = useParams()
  const { estado, tentarDeNovo } = useRecursoDoPainel(buscarEquipe)

  if (estado.situacao === 'carregando') return <div aria-busy="true" aria-label="Carregando o perfil"><Skeleton className="h-24" /></div>
  if (estado.situacao === 'erro') return <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />
  const membro = estado.dados.find((item) => item.id === id)
  if (!membro) return <EmptyState icone={UserX} titulo="Funcionário não encontrado" descricao="Ele pode ter sido removido. Volte para a equipe e escolha outro." acao={<VoltarParaEquipe />} />
  return <ConteudoDoPerfil membro={membro} />
}
