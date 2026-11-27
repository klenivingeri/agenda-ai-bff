import { TriangleAlert } from 'lucide-react'
import { Button } from './Button.tsx'
import { EmptyState } from './EmptyState.tsx'

interface ErrorStateProps {
  mensagem?: string
  aoTentarDeNovo?: () => void
}

/** Erro de carregamento (sem conexão ou falha do servidor), com botão para tentar de novo. */
export function ErrorState({ mensagem = 'Verifique a conexão e tente de novo.', aoTentarDeNovo }: ErrorStateProps) {
  return (
    <EmptyState
      icone={TriangleAlert}
      titulo="Não foi possível carregar"
      descricao={mensagem}
      acao={aoTentarDeNovo && <Button variante="secundario" onClick={aoTentarDeNovo}>Tentar de novo</Button>}
    />
  )
}
