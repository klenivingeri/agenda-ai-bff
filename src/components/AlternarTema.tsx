import { Moon, Sun } from 'lucide-react'
import { useTema } from '@/hooks/useTema.ts'
import { Button } from '@/components/ui/Button.tsx'

export function AlternarTema() {
  const { tema, alternar } = useTema()
  const Icone = tema === 'escuro' ? Sun : Moon

  return (
    <Button variante="fantasma" tamanho="icone" aria-label={tema === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={alternar}>
      <Icone aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}
