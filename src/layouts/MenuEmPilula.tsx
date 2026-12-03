import { NavLink } from 'react-router-dom'
import { useOcultarAoRolar } from '@/hooks/useOcultarAoRolar.ts'
import { cn } from '@/lib/cn.ts'
import { PAGINAS_NO_HAMBURGUER, type ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

const CLASSE_BOTAO =
  'flex h-14 w-14 min-w-0 shrink flex-col items-center justify-center gap-0.5 rounded-full transition'
const CLASSE_ROTULO = 'max-w-full truncate px-1 text-[9px] font-medium leading-snug'
const CLASSE_ATIVO = 'text-brand-default'
const CLASSE_INATIVO = 'text-neutro-500 hover:opacity-70'

const CLASSE_LISTA =
  'pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-1 overflow-x-auto rounded-full border border-neutro-200 bg-bg-component/90 p-1 shadow-xl backdrop-blur-lg [scrollbar-width:none]'

function ItemDaPilula({ item }: { item: ItemDoPainel }) {
  const Icone = item.icone
  const classes = ({ isActive }: { isActive: boolean }) => cn(CLASSE_BOTAO, isActive ? CLASSE_ATIVO : CLASSE_INATIVO)

  return (
    <NavLink to={item.rota} end={item.rota === '/painel'} aria-label={item.rotulo} className={classes}>
      <Icone aria-hidden="true" className="h-6 w-6" />
      <span className={CLASSE_ROTULO}>{item.rotulo}</span>
    </NavLink>
  )
}

function ListaDaPilula() {
  const itens = useItensDoPainel().filter((item) => !PAGINAS_NO_HAMBURGUER.includes(item.pagina))
  return (
    <ul className={CLASSE_LISTA}>
      {itens.map((item) => (
        <li key={item.rota} className="min-w-0 shrink">
          <ItemDaPilula item={item} />
        </li>
      ))}
    </ul>
  )
}

/** Menu flutuante do painel no celular: some ao rolar para baixo e volta ao rolar para cima. Configuração e Assinatura ficam no menu hambúrguer do cabeçalho. */
export function MenuEmPilula() {
  const visivel = useOcultarAoRolar()

  return (
    <nav
      aria-label="Painel"
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-2 z-40 flex justify-center pb-[env(safe-area-inset-bottom)] transition-transform duration-300 lg:hidden',
        visivel ? 'translate-y-0' : 'translate-y-28',
      )}
    >
      <ListaDaPilula />
    </nav>
  )
}
