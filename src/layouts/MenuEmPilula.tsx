import { NavLink } from 'react-router-dom'
import { useOcultarAoRolar } from '@/hooks/useOcultarAoRolar.ts'
import { cn } from '@/lib/cn.ts'
import type { ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

function ItemDaPilula({ item }: { item: ItemDoPainel }) {
  const Icone = item.icone
  const classes = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex h-12 w-12 items-center justify-center rounded-full transition',
      isActive ? 'bg-brand-default text-brand-contrast shadow-lg' : 'text-neutro-500 hover:opacity-70',
    )

  return (
    <NavLink to={item.rota} end={item.rota === '/painel'} aria-label={item.rotulo} className={classes}>
      <Icone aria-hidden="true" className="h-6 w-6" />
    </NavLink>
  )
}

function ListaDaPilula() {
  const itens = useItensDoPainel()

  return (
    <ul className="flex items-center gap-1 rounded-full border border-neutro-200 bg-bg-component/90 p-1 shadow-xl backdrop-blur-lg">
      {itens.map((item) => (
        <li key={item.rota}>
          <ItemDaPilula item={item} />
        </li>
      ))}
    </ul>
  )
}

/** Menu flutuante do painel no celular: some ao rolar para baixo e volta ao rolar para cima. */
export function MenuEmPilula() {
  const visivel = useOcultarAoRolar()

  return (
    <nav
      aria-label="Painel"
      className={cn(
        'fixed bottom-4 left-1/2 z-40 -translate-x-1/2 pb-[env(safe-area-inset-bottom)] transition-transform duration-300 lg:hidden',
        visivel ? 'translate-y-0' : 'translate-y-28',
      )}
    >
      <ListaDaPilula />
    </nav>
  )
}
