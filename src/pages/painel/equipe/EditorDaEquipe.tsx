import { Plus } from 'lucide-react'
import type { FuncionamentoDiaDto, MembroAdminDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ListaDaEquipe } from './ListaDaEquipe.tsx'
import { ModalDeMembro } from './ModalDeMembro.tsx'

/** O que está aberto: o formulário do membro (`membro` nulo = convite). */
export interface Aberto {
  membro: MembroAdminDto | null
}

/** Convida um membro; fica no cabeçalho da página, na linha do título. */
export function BotaoDeNovoMembro({ aoClicar }: { aoClicar: () => void }) {
  return (
    <Button onClick={aoClicar}>
      <Plus aria-hidden="true" className="h-4 w-4" /> Membro
    </Button>
  )
}

interface EditorDaEquipeProps {
  equipe: readonly MembroAdminDto[]
  funcionamento: readonly FuncionamentoDiaDto[]
  /** O modal aberto fica na página, que também tem o botão de convidar. */
  aberto: Aberto | null
  aoAbrir: (aberto: Aberto | null) => void
  /** Busca a equipe de novo; roda depois de salvar, antes de fechar o modal. */
  aoAtualizar: () => Promise<void>
}

/** Lista da equipe com o modal de convidar e editar. */
export function EditorDaEquipe({ equipe, funcionamento, aberto, aoAbrir, aoAtualizar }: EditorDaEquipeProps) {
  const fechar = () => aoAbrir(null)
  const concluir = async () => {
    await aoAtualizar()
    fechar()
  }

  return (
    <div className="space-y-4">
      <ListaDaEquipe equipe={equipe} aoEditar={(membro) => aoAbrir({ membro })} />
      {aberto && <ModalDeMembro membro={aberto.membro} funcionamento={funcionamento} aoFechar={fechar} aoConcluir={concluir} />}
    </div>
  )
}
