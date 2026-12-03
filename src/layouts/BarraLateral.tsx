import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/cn.ts'
import { useSite } from '@/site/siteContext.ts'
import type { ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

function ItemDaBarra({ item }: { item: ItemDoPainel }) {
  const Icone = item.icone
  const classes = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
      isActive ? 'bg-brand-default text-brand-contrast' : 'text-neutro-600 hover:bg-neutro-100',
    )

  return (
    <NavLink to={item.rota} end={item.rota === '/painel'} className={classes}>
      <Icone aria-hidden="true" className="h-5 w-5" />
      {item.rotulo}
    </NavLink>
  )
}

/** Menu lateral fixo do painel no computador, com a versão do app no rodapé. No celular quem navega é o menu em pílula. */
export function BarraLateral() {
  const itens = useItensDoPainel()
  const { site } = useSite()
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 flex-none flex-col gap-4 border-r border-neutro-200 bg-bg-component p-3 lg:flex">
      <div className="flex items-center gap-2 px-3 py-2 text-lg font-bold text-text-default">
        <img src="/api/site/marca/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
        {site.nome}
      </div>
      <nav aria-label="Painel" className="flex flex-col gap-1">
        {itens.map((item) => (
          <ItemDaBarra key={item.rota} item={item} />
        ))}
      </nav>
      <p className="mt-auto px-3 text-xs text-neutro-500" title="Versão do app">v{__APP_VERSION__}</p>
    </aside>
  )
}
