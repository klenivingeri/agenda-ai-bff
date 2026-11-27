import type { ReactNode } from 'react'
import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'

interface LinhaDoCatalogoProps {
  titulo: string
  /** Segunda linha: o que ajuda a reconhecer o item (preço, duração, subcategorias). */
  detalhes: string
  /** Selos como "Inativa" ou "Com perguntas". */
  selos?: ReactNode
  aoEditar: () => void
}

/** Uma linha das listas do catálogo: título, detalhes, selos e o botão de editar. */
export function LinhaDoCatalogo({ titulo, detalhes, selos, aoEditar }: LinhaDoCatalogoProps) {
  return (
    <li>
      <Card className="flex items-center gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-text-default">{titulo}</h3>
            {selos}
          </div>
          <p className="text-xs text-neutro-500">{detalhes}</p>
        </div>
        <Button variante="secundario" tamanho="icone" aria-label={`Editar ${titulo}`} onClick={aoEditar}>
          <Pencil aria-hidden="true" className="h-4 w-4" />
        </Button>
      </Card>
    </li>
  )
}
