import { useLayoutEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { AlternarTema } from '@/components/AlternarTema.tsx'
import { aplicarCorPrincipal } from '@/lib/brand.ts'
import { guardarCor } from '@/lib/marcaGuardada.ts'
import { storage } from '@/services/storageService.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { useSite } from '@/site/siteContext.ts'
import { BarraLateral } from './BarraLateral.tsx'
import { MenuDoUsuario } from './MenuDoUsuario.tsx'
import { MenuHamburguer } from './MenuHamburguer.tsx'
import { MenuEmPilula } from './MenuEmPilula.tsx'

/** Logo e nome da barbearia no cabeçalho do celular (no computador ficam na barra lateral). */
function NomeNoCabecalho() {
  const { site } = useSite()
  return (
    <div className="flex min-w-0 items-center gap-2 font-bold text-text-default lg:hidden">
      <img src="/api/site/marca/icon-192.png" alt="" width={32} height={32} className="h-8 w-8 flex-none rounded-lg" />
      <span className="truncate">{site.nome}</span>
    </div>
  )
}

function CabecalhoDoPainel() {
  return (
    <header className="flex min-h-14 items-center justify-between gap-3 border-b border-neutro-200 bg-bg-component px-4 lg:justify-end">
      <NomeNoCabecalho />
      <div className="flex items-center gap-1">
        <div className="hidden items-center gap-1 lg:flex">
          <AlternarTema />
          <MenuDoUsuario />
        </div>
        <MenuHamburguer />
      </div>
    </header>
  )
}

/**
 * Casca do painel da equipe. Computador: barra lateral fixa. Celular: cabeçalho e menu em pílula embaixo.
 * A sessão e o papel de quem entrou são exigidos por `ExigirSessao` e `ExigirAcesso` (src/sessao), que envolvem esta casca.
 */
export function PainelLayout() {
  const { corDoPainel } = useUsuarioLogado()
  useLayoutEffect(() => {
    guardarCor(storage, 'painel', corDoPainel)
    return aplicarCorPrincipal(corDoPainel)
  }, [corDoPainel])

  return (
    <div className="min-h-dvh lg:flex">
      <BarraLateral />
      <div className="flex min-w-0 flex-1 flex-col">
        <CabecalhoDoPainel />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-4 pb-28 lg:pb-6">
          <Outlet />
        </main>
      </div>
      <MenuEmPilula />
    </div>
  )
}
