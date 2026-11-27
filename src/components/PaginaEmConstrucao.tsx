import { Construction } from 'lucide-react'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'

interface PaginaEmConstrucaoProps {
  titulo: string
  /** Em que etapa do plano (docs/proposta.md) a página ganha conteúdo. */
  etapa: string
}

/** Marcador das páginas que existem na rota mas ainda não têm conteúdo. */
export function PaginaEmConstrucao({ titulo, etapa }: PaginaEmConstrucaoProps) {
  return (
    <>
      <PageHeader titulo={titulo} />
      <EmptyState icone={Construction} titulo="Em construção" descricao={`Esta página ganha conteúdo na ${etapa} do plano.`} />
    </>
  )
}
