import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { FuncionamentoDiaDto, MembroAdminDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ListaDaEquipe } from './ListaDaEquipe.tsx'
import { ModalDeMembro } from './ModalDeMembro.tsx'

/** O que está aberto: o formulário do membro (`membro` nulo = convite). */
interface Aberto {
  membro: MembroAdminDto | null
}

interface EditorDaEquipeProps {
  equipe: readonly MembroAdminDto[]
  funcionamento: readonly FuncionamentoDiaDto[]
  /** Busca a equipe de novo; roda depois de salvar, antes de fechar o modal. */
  aoAtualizar: () => Promise<void>
}

/** Lista da equipe com o modal de convidar e editar. */
export function EditorDaEquipe({ equipe, funcionamento, aoAtualizar }: EditorDaEquipeProps) {
  const [aberto, definirAberto] = useState<Aberto | null>(null)
  const fechar = () => definirAberto(null)
  const concluir = async () => {
    await aoAtualizar()
    fechar()
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => definirAberto({ membro: null })}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Novo membro
        </Button>
      </div>
      <ListaDaEquipe equipe={equipe} aoEditar={(membro) => definirAberto({ membro })} />
      {aberto && <ModalDeMembro membro={aberto.membro} funcionamento={funcionamento} aoFechar={fechar} aoConcluir={concluir} />}
    </div>
  )
}
