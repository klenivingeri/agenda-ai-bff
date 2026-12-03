import { useEffect, useRef, useState } from 'react'
import { LogOut, Menu } from 'lucide-react'
import { NavLink, useLocation } from 'react-router-dom'
import { AlternarTema } from '@/components/AlternarTema.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { cn } from '@/lib/cn.ts'
import { ROTULO_DO_PAPEL } from '@/lib/papeis.ts'
import { useSessao, useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { ITEM_ESTATISTICAS, PAGINAS_NO_HAMBURGUER, type ItemDoPainel } from './painelNav.ts'
import { useItensDoPainel } from './useItensDoPainel.ts'

function useFecharAoTocarFora(ativo: boolean, fechar: () => void) {
  const ref = useRef<HTMLDivElement>(null)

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

const CLASSE_ITEM = 'flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition hover:bg-neutro-100'

function CabecalhoDaLista() {
  const usuario = useUsuarioLogado()
  return (
    <li className="flex items-center justify-between gap-2 px-3 py-1">
      <p className="min-w-0 text-sm leading-tight">
        <span className="block truncate font-medium text-text-default">{usuario.nome}</span>
        <span className="block text-xs text-neutro-500">{ROTULO_DO_PAPEL[usuario.papel]}</span>
      </p>
      <AlternarTema />
    </li>
  )
}

function ItemDeSair() {
  const { sair } = useSessao()
  return (
    <li className="mt-1 flex items-center border-t border-neutro-200 pt-1">
      <button type="button" onClick={() => void sair()} className={cn(CLASSE_ITEM, 'flex-1 text-text-default')}>
        <LogOut aria-hidden="true" className="h-5 w-5" />
        Sair
      </button>
      <span className="px-3 text-xs text-neutro-500" title="Versão do app">v{__APP_VERSION__}</span>
    </li>
  )
}

/** O item de Estatísticas tem a mesma rota de Serviços, mudando só o `?visao=`: só ele fica ativo quando a busca da URL bate. */
function itemAtivo(rota: string, rotaAtiva: boolean, busca: string): boolean {
  const [, buscaDoItem] = rota.split('?')
  return rotaAtiva && (buscaDoItem === undefined || busca === `?${buscaDoItem}`)
}

function ItemDaLista({ item: { rota, rotulo, icone: Icone }, fechar }: { item: ItemDoPainel; fechar: () => void }) {
  const { search } = useLocation()
  return (
    <li>
      <NavLink to={rota} onClick={fechar} className={({ isActive }) => cn(CLASSE_ITEM, itemAtivo(rota, isActive, search) ? 'text-brand-default' : 'text-text-default')}>
        <Icone aria-hidden="true" className="h-5 w-5" />
        {rotulo}
      </NavLink>
    </li>
  )
}

function ListaDoHamburguer({ itens, fechar }: { itens: readonly ItemDoPainel[]; fechar: () => void }) {
  return (
    <ul className="absolute right-0 top-full z-50 mt-1 w-60 rounded-xl border border-neutro-200 bg-bg-component p-1 shadow-xl">
      <CabecalhoDaLista />
      {itens.map((item) => <ItemDaLista key={item.rota} item={item} fechar={fechar} />)}
      <ItemDeSair />
    </ul>
  )
}

/** Menu do cabeçalho, só no celular: nome, tema, Equipe, Estatísticas, Configuração, Assinatura e Sair (no computador ficam na barra lateral e no cabeçalho). */
export function MenuHamburguer() {
  const [aberto, setAberto] = useState(false)
  const doPainel = useItensDoPainel()
  const estatisticas = doPainel.some((item) => item.pagina === 'servicos') ? [ITEM_ESTATISTICAS] : []
  const itens = [...doPainel.filter((item) => PAGINAS_NO_HAMBURGUER.includes(item.pagina)), ...estatisticas]
  const ref = useFecharAoTocarFora(aberto, () => setAberto(false))

  return (
    <div ref={ref} className="relative lg:hidden">
      <Button variante="fantasma" tamanho="icone" aria-label="Menu" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <Menu aria-hidden="true" className="h-5 w-5" />
      </Button>
      {aberto && <ListaDoHamburguer itens={itens} fechar={() => setAberto(false)} />}
    </div>
  )
}
