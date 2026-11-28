import { Check } from 'lucide-react'

/** Lista de pontos com o "visto" laranja, usada ao lado das maquetes. */
export function Destaques({ itens }: { itens: readonly string[] }) {
  return (
    <ul className="mt-8 space-y-4">
      {itens.map((item) => (
        <li key={item} className="flex items-start gap-3 text-lg text-neutral-200">
          <span className="mt-1 flex h-6 w-6 flex-none items-center justify-center rounded-full bg-orange-500/15 text-orange-400"><Check aria-hidden="true" className="h-4 w-4" /></span>
          {item}
        </li>
      ))}
    </ul>
  )
}
