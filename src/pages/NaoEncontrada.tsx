import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState.tsx'

export function NaoEncontrada() {
  return (
    <EmptyState
      icone={SearchX}
      titulo="Página não encontrada"
      descricao="O endereço não existe ou mudou de lugar."
      acao={
        <Link to="/" className="inline-flex h-11 items-center rounded-lg bg-brand-default px-4 text-sm font-medium text-brand-contrast">
          Voltar para o início
        </Link>
      }
    />
  )
}
