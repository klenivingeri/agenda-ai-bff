import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button.tsx'
import { cn } from '@/lib/cn.ts'
import { motivoDeBloqueio, type TotalDoPedido } from '@/lib/pedido/calculo.ts'

/** Botão que leva o pedido para a escolha do horário. Fica desligado até haver serviço e a duração caber no limite. */
export function IrParaHorarios({ total, className }: { total: TotalDoPedido; className?: string }) {
  const navegar = useNavigate()

  return (
    <Button className={cn('flex-none', className)} disabled={motivoDeBloqueio(total) !== null} onClick={() => navegar('/horario')}>
      Escolher horário
    </Button>
  )
}
