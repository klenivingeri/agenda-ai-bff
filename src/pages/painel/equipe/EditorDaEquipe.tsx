import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { FuncionamentoDiaDto, MembroAdminDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ListaDaEquipe } from './ListaDaEquipe.tsx'
import { ModalDeMembro } from './ModalDeMembro.tsx'
import { ModalDeSenha } from './ModalDeSenha.tsx'

/** O que está aberto: o formulário do membro (`membro` nulo = convite) ou a troca de senha. */
type Aberto = { tipo: 'membro'; membro: MembroAdminDto | null } | { tipo: 'senha'; membro: MembroAdminDto }

interface EditorDaEquipeProps {
  equipe: readonly MembroAdminDto[]
  funcionamento: readonly FuncionamentoDiaDto[]
  /** Busca a equipe de novo; roda depois de salvar, antes de fechar o modal. */
  aoAtualizar: () => Promise<void>
}

/** Lista da equipe com os modais de convidar, editar e redefinir senha. */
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
        <Button onClick={() => definirAberto({ tipo: 'membro', membro: null })}>
          <Plus aria-hidden="true" className="h-4 w-4" /> Novo membro
        </Button>
      </div>
      <ListaDaEquipe equipe={equipe} aoEditar={(membro) => definirAberto({ tipo: 'membro', membro })} aoRedefinirSenha={(membro) => definirAberto({ tipo: 'senha', membro })} />
      {aberto?.tipo === 'membro' && <ModalDeMembro membro={aberto.membro} funcionamento={funcionamento} aoFechar={fechar} aoConcluir={concluir} />}
      {aberto?.tipo === 'senha' && <ModalDeSenha membro={aberto.membro} aoFechar={fechar} />}
    </div>
  )
}
