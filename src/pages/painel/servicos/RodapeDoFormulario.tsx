import { Button } from '@/components/ui/Button.tsx'

interface RodapeDoFormularioProps {
  carregando: boolean
  aoCancelar: () => void
}

/** Botões de fim de formulário em modal: cancelar e salvar. */
export function RodapeDoFormulario({ carregando, aoCancelar }: RodapeDoFormularioProps) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button variante="secundario" onClick={aoCancelar}>
        Cancelar
      </Button>
      <Button type="submit" carregando={carregando}>
        Salvar
      </Button>
    </div>
  )
}
