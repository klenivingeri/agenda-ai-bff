import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { matchPath, NavLink, useLocation } from 'react-router-dom'
import { useOcultarAoRolar } from '@/hooks/useOcultarAoRolar.ts'
import { cn } from '@/lib/cn.ts'
import type { PaginaDoPainel } from '../../shared/permissoes.ts'
import type { ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

/** Uso do dia a dia, sempre à mão; a Agenda fica no centro. O resto vive na faixa que expande. */
const FIXOS: readonly PaginaDoPainel[] = ['clientes', 'agenda', 'perfil']

const CLASSE_BOTAO = 'flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition'
const CLASSE_ATIVO = 'bg-brand-default text-brand-contrast shadow-lg'
const CLASSE_INATIVO = 'text-neutro-500 hover:opacity-70'

function ItemDaPilula({ item, aoEscolher }: { item: ItemDoPainel; aoEscolher: () => void }) {
  const Icone = item.icone
  const classes = ({ isActive }: { isActive: boolean }) => cn(CLASSE_BOTAO, isActive ? CLASSE_ATIVO : CLASSE_INATIVO)

  return (
    <NavLink to={item.rota} end={item.rota === '/painel'} aria-label={item.rotulo} className={classes} onClick={aoEscolher}>
      <Icone aria-hidden="true" className="h-6 w-6" />
    </NavLink>
  )
}

interface BotaoExpandirProps {
  aberto: boolean
  destacado: boolean
  alternar: () => void
}

function BotaoExpandir({ aberto, destacado, alternar }: BotaoExpandirProps) {
  const Icone = aberto ? ChevronLeft : ChevronRight

  return (
    <li className="shrink-0">
      <button
        type="button"
        aria-label={aberto ? 'Recolher menu' : 'Mais opções'}
        aria-expanded={aberto}
        onClick={alternar}
        className={cn(CLASSE_BOTAO, destacado && !aberto ? CLASSE_ATIVO : CLASSE_INATIVO)}
      >
        <Icone aria-hidden="true" className="h-6 w-6" />
      </button>
    </li>
  )
}

function useItensSeparados() {
  // A Configuração fica no cabeçalho do celular (ao lado do tema), não na pílula.
  const itens = useItensDoPainel().filter((item) => item.pagina !== 'configuracao')
  const fixos = FIXOS.flatMap((pagina) => itens.filter((item) => item.pagina === pagina))
  return { fixos, extras: itens.filter((item) => !FIXOS.includes(item.pagina)) }
}

function useFecharAoTocarFora(ativo: boolean, fechar: () => void) {
  const ref = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!ativo) return
    const aoTocar = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) fechar()
    }
    document.addEventListener('pointerdown', aoTocar)
    return () => document.removeEventListener('pointerdown', aoTocar)
  }, [ativo, fechar])

  return ref
}

const CLASSE_LISTA =
  'flex max-w-[calc(100vw-2rem)] items-center gap-1 overflow-x-auto rounded-full border border-neutro-200 bg-bg-component/90 p-1 shadow-xl backdrop-blur-lg [scrollbar-width:none]'

function ListaDaPilula({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const { pathname } = useLocation()
  const { fixos, extras } = useItensSeparados()
  const fechar = () => setAberto(false)
  const ref = useFecharAoTocarFora(aberto, fechar)
  const extraAtivo = extras.some((item) => matchPath({ path: item.rota }, pathname))

  return (
    <ul ref={ref} className={CLASSE_LISTA}>
      {[...fixos, ...(aberto ? extras : [])].map((item) => (
        <li key={item.rota} className="shrink-0">
          <ItemDaPilula item={item} aoEscolher={fechar} />
        </li>
      ))}
      {extras.length > 0 && <BotaoExpandir aberto={aberto} destacado={extraAtivo} alternar={() => setAberto(!aberto)} />}
    </ul>
  )
}

/** Menu flutuante do painel no celular: some ao rolar para baixo e volta ao rolar para cima. */
export function MenuEmPilula() {
  const visivel = useOcultarAoRolar()
  const [aberto, setAberto] = useState(false)

  return (
    <nav
      aria-label="Painel"
      className={cn(
        'fixed bottom-4 left-1/2 z-40 -translate-x-1/2 pb-[env(safe-area-inset-bottom)] transition-transform duration-300 lg:hidden',
        visivel ? 'translate-y-0' : 'translate-y-28',
      )}
    >
      <ListaDaPilula aberto={aberto && visivel} setAberto={setAberto} />
    </nav>
  )
}
