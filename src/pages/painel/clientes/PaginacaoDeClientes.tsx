import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'

interface PaginacaoDeClientesProps {
  pagina: number
  totalDePaginas: number
  total: number
  aoIrPara: (pagina: number) => void
}

/** Rodapé da lista: anterior, "Página 2 de 5" e próxima. Some quando tudo cabe numa página só. */
export function PaginacaoDeClientes({ pagina, totalDePaginas, total, aoIrPara }: PaginacaoDeClientesProps) {
  if (totalDePaginas <= 1) return null
  return (
    <nav aria-label="Páginas de clientes" className="mt-4 flex items-center justify-between gap-2">
      <Button variante="secundario" disabled={pagina <= 1} onClick={() => aoIrPara(pagina - 1)}>
        <ChevronLeft aria-hidden="true" className="h-4 w-4" /> Anterior
      </Button>
      <span className="text-center text-xs text-neutro-500">
        Página {pagina} de {totalDePaginas}
        <br />
        {total} clientes
      </span>
      <Button variante="secundario" disabled={pagina >= totalDePaginas} onClick={() => aoIrPara(pagina + 1)}>
        Próxima <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </nav>
  )
}
