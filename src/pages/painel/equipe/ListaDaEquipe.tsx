import { KeyRound, Pencil, UserRound, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { MembroAdminDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'

interface AcoesDaEquipe {
  aoEditar: (membro: MembroAdminDto) => void
  aoRedefinirSenha: (membro: MembroAdminDto) => void
}

function descreverMembro(membro: MembroAdminDto): string {
  const diasDeTrabalho = membro.horarios.filter((horario) => horario.expediente !== null).length
  const dias = diasDeTrabalho === 1 ? '1 dia por semana' : `${diasDeTrabalho} dias por semana`
  return membro.atende ? `${membro.email} · ${dias}` : `${membro.email} · não atende clientes`
}

function TituloDoMembro({ membro }: { membro: MembroAdminDto }) {
  return (
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="truncate text-sm font-semibold text-text-default">{membro.nome}</h3>
        <Badge>{ROTULO_DO_PAPEL[membro.papel]}</Badge>
        {!membro.ativo && <Badge>Inativo</Badge>}
      </div>
      <p className="truncate text-xs text-neutro-500">{descreverMembro(membro)}</p>
    </div>
  )
}

function LinhaDoMembro({ membro, aoEditar, aoRedefinirSenha }: AcoesDaEquipe & { membro: MembroAdminDto }) {
  const navegar = useNavigate()
  return (
    <li>
      <Card className="flex items-center gap-2">
        <TituloDoMembro membro={membro} />
        <Button variante="secundario" tamanho="icone" aria-label={`Perfil e estatísticas de ${membro.nome}`} onClick={() => navegar(`/painel/equipe/${encodeURIComponent(membro.id)}`)}>
          <UserRound aria-hidden="true" className="h-4 w-4" />
        </Button>
        <Button variante="secundario" tamanho="icone" aria-label={`Nova senha de ${membro.nome}`} onClick={() => aoRedefinirSenha(membro)}>
          <KeyRound aria-hidden="true" className="h-4 w-4" />
        </Button>
        <Button variante="secundario" tamanho="icone" aria-label={`Editar ${membro.nome}`} onClick={() => aoEditar(membro)}>
          <Pencil aria-hidden="true" className="h-4 w-4" />
        </Button>
      </Card>
    </li>
  )
}

/** Lista da equipe, com os inativos marcados. Vazia só antes do primeiro admin existir, mas fica o estado por segurança. */
export function ListaDaEquipe({ equipe, ...acoes }: AcoesDaEquipe & { equipe: readonly MembroAdminDto[] }) {
  if (equipe.length === 0) return <EmptyState icone={Users} titulo="Ninguém na equipe ainda" descricao="Adicione o primeiro barbeiro para ele aparecer no site." />
  return (
    <ul className="space-y-2">
      {equipe.map((membro) => (
        <LinhaDoMembro key={membro.id} membro={membro} {...acoes} />
      ))}
    </ul>
  )
}
