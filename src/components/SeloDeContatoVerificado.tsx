import { BadgeCheck } from 'lucide-react'
import { Badge } from '@/components/ui/Badge.tsx'
import { cn } from '@/lib/cn.ts'

/** Selo verde "Verificado" ao lado do cliente, no painel. É de quem entrou com a conta Google; quem agendou sem login fica sem selo, sem aviso. */
export function SeloDeContatoVerificado({ className }: { className?: string }) {
  return (
    <Badge variante="sucesso" className={cn('gap-1', className)} title="Contato verificado">
      <BadgeCheck aria-hidden="true" className="h-4 w-4" />
      Verificado
    </Badge>
  )
}
