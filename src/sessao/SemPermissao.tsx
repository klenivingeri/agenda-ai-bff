import { ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/ui/EmptyState.tsx'

/** Estado "Sem permissão" do docs/explore.md (8.6). */
export function SemPermissao() {
  return (
    <EmptyState
      icone={ShieldAlert}
      titulo="Você não tem acesso a esta página"
      descricao="Seu perfil não inclui esta área. Peça a um administrador se precisar dela."
      acao={<Link to="/painel" className="text-sm font-medium text-brand-default underline">Voltar para a agenda</Link>}
    />
  )
}
