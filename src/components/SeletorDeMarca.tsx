import { MARCAS, type MarcaDoSite } from '../../shared/marcas.ts'
import { cn } from '@/lib/cn.ts'

interface Props {
  valor: string
  onChange: (cor: string) => void
  /** As cores oferecidas; por padrão, todas as da marca. O tema do painel passa só as que não parecem aviso. */
  marcas?: readonly MarcaDoSite[]
  rotulo?: string
}

/** Cores fixas; o tom e o texto de cada uma se ajustam ao tema claro e escuro. */
export function SeletorDeMarca({ valor, onChange, marcas = MARCAS, rotulo = 'Cor da marca' }: Props) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex flex-wrap gap-3">
      {marcas.map((marca) => (
        <button
          key={marca.cor}
          type="button"
          role="radio"
          aria-checked={marca.cor === valor}
          aria-label={marca.nome}
          title={marca.nome}
          onClick={() => onChange(marca.cor)}
          style={{ backgroundColor: marca.cor }}
          className={cn('h-11 w-11 rounded-full ring-2 ring-offset-2 ring-offset-bg-component', marca.cor === valor ? 'ring-text-default' : 'ring-transparent')}
        />
      ))}
    </div>
  )
}
