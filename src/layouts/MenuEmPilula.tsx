import { useEffect, useRef, useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { matchPath, NavLink, useLocation } from 'react-router-dom'
import { useOcultarAoRolar } from '@/hooks/useOcultarAoRolar.ts'
import { cn } from '@/lib/cn.ts'
import type { PaginaDoPainel } from '../../shared/permissoes.ts'
import type { ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

/** Uso do dia a dia, sempre à mão; a Agenda é o primeiro botão. O resto vive na faixa que expande. */
const FIXOS: readonly PaginaDoPainel[] = ['agenda', 'clientes', 'perfil']

const CLASSE_BOTAO =
  'flex h-14 w-14 min-w-0 shrink flex-col items-center justify-center gap-0.5 rounded-full transition'
const CLASSE_ROTULO = 'max-w-full truncate px-1 text-[10px] font-medium leading-none'
const CLASSE_ATIVO = 'text-brand-default'
const CLASSE_INATIVO = 'text-neutro-500 hover:opacity-70'

function ItemDaPilula({ item, aoEscolher }: { item: ItemDoPainel; aoEscolher: () => void }) {
  const Icone = item.icone
  const classes = ({ isActive }: { isActive: boolean }) => cn(CLASSE_BOTAO, isActive ? CLASSE_ATIVO : CLASSE_INATIVO)

  return (
    <NavLink to={item.rota} end={item.rota === '/painel'} aria-label={item.rotulo} className={classes} onClick={aoEscolher}>
      <Icone aria-hidden="true" className="h-6 w-6" />
      <span className={CLASSE_ROTULO}>{item.rotulo}</span>
    </NavLink>
  )
}

/** Só aparece com o menu fechado; aberto, fecha ao tocar fora ou ao escolher um item. */
function BotaoExpandir({ destacado, expandir }: { destacado: boolean; expandir: () => void }) {
  return (
    <li className="min-w-0 shrink">
      <button
        type="button"
        aria-label="Mais opções"
        aria-expanded={false}
        onClick={expandir}
        className={cn(CLASSE_BOTAO, destacado ? CLASSE_ATIVO : CLASSE_INATIVO)}
      >
        <ChevronRight aria-hidden="true" className="h-6 w-6" />
        <span className={CLASSE_ROTULO}>Mais</span>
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

interface ItemExtraProps {
  item: ItemDoPainel
  aberto: boolean
  ordem: number
  aoEscolher: () => void
}

/** Como num acordeão: cada botão aparece em sequência conforme a faixa se abre; ao fechar somem juntos. */
function ItemExtra({ item, aberto, ordem, aoEscolher }: ItemExtraProps) {
  return (
    <li
      className={cn(
        'min-w-0 shrink transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none',
        aberto ? 'scale-100 opacity-100' : 'scale-75 opacity-0',
      )}
      style={{ transitionDelay: aberto ? `${100 + ordem * 80}ms` : '0ms' }}
    >
      <ItemDaPilula item={item} aoEscolher={aoEscolher} />
    </li>
  )
}

interface ItensExtrasProps {
  extras: readonly ItemDoPainel[]
  aberto: boolean
  aoEscolher: () => void
}

/** A pílula cresce aos poucos: a largura da faixa anima de 0fr a 1fr (sempre montada, `inert` quando fechada). */
function ItensExtras({ extras, aberto, aoEscolher }: ItensExtrasProps) {
  return (
    <li
      inert={!aberto}
      className={cn(
        'grid min-w-0 shrink transition-[grid-template-columns,margin] duration-500 ease-out motion-reduce:transition-none',
        aberto ? 'mr-0 grid-cols-[1fr]' : '-mr-1 grid-cols-[0fr]',
      )}
    >
      <ul className="flex min-w-0 items-center gap-1 overflow-hidden">
        {extras.map((item, i) => (
          <ItemExtra key={item.rota} item={item} aberto={aberto} ordem={i} aoEscolher={aoEscolher} />
        ))}
      </ul>
    </li>
  )
}

const CLASSE_LISTA =
  'pointer-events-auto flex max-w-[calc(100vw-2rem)] items-center gap-1 overflow-x-auto rounded-full border border-neutro-200 bg-bg-component/90 p-1 shadow-xl backdrop-blur-lg [scrollbar-width:none]'

function ListaDaPilula({ aberto, setAberto }: { aberto: boolean; setAberto: (v: boolean) => void }) {
  const { pathname } = useLocation()
  const { fixos, extras } = useItensSeparados()
  const fechar = () => setAberto(false)
  const ref = useFecharAoTocarFora(aberto, fechar)
  const extraAtivo = extras.some((item) => matchPath({ path: item.rota }, pathname))

  return (
    <ul ref={ref} className={CLASSE_LISTA}>
      {fixos.map((item) => (
        <li key={item.rota} className="min-w-0 shrink">
          <ItemDaPilula item={item} aoEscolher={fechar} />
        </li>
      ))}
      {extras.length > 0 && <ItensExtras extras={extras} aberto={aberto} aoEscolher={fechar} />}
      {extras.length > 0 && !aberto && <BotaoExpandir destacado={extraAtivo} expandir={() => setAberto(true)} />}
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
        'pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center pb-[env(safe-area-inset-bottom)] transition-transform duration-300 lg:hidden',
        visivel ? 'translate-y-0' : 'translate-y-28',
      )}
    >
      <ListaDaPilula aberto={aberto && visivel} setAberto={setAberto} />
    </nav>
  )
}
