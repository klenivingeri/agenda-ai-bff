import { useLayoutEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { ContaProvider } from '@/conta/ContaProvider.tsx'
import { PedidoProvider } from '@/pages/cliente/PedidoProvider.tsx'
import { LinksLegais } from '@/legal/LinksLegais.tsx'
import { aplicarCorPrincipal } from '@/lib/brand.ts'
import { guardarCor } from '@/lib/marcaGuardada.ts'
import { storage } from '@/services/storageService.ts'
import { SiteProvider } from '@/site/SiteProvider.tsx'
import { useSite } from '@/site/siteContext.ts'
import { CabecalhoCliente } from './CabecalhoCliente.tsx'

/** A cor da marca da barbearia vale só para o site do cliente; o painel usa a cor de cada usuário. */
function AplicarMarcaDoSite() {
  const { site } = useSite()
  const cor = site.aparencia.corPrincipal
  // Antes da pintura (layout effect), para a cor padrão não aparecer nem por um quadro.
  useLayoutEffect(() => {
    guardarCor(storage, 'site', cor)
    return aplicarCorPrincipal(cor)
  }, [cor])
  return null
}

/**
 * Casca do site do cliente: cabeçalho fixo e conteúdo centralizado. A largura máxima cresce no
 * computador para caber duas colunas (escolha à esquerda, resumo à direita). O `SiteProvider` busca
 * o site público uma vez para todas as páginas, o `ContaProvider` busca o perfil do cliente (há conta ou não), e o `PedidoProvider` guarda o agendamento em andamento na memória.
 */
export function ClienteLayout() {
  return (
    <SiteProvider>
      <ContaProvider>
        <PedidoProvider>
          <AplicarMarcaDoSite />
          <div className="flex min-h-dvh flex-col">
            <CabecalhoCliente />
            <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-4 lg:max-w-5xl">
              <Outlet />
            </main>
            <footer className="mx-auto w-full max-w-2xl px-4 pb-6 pt-2 text-xs text-neutro-500 lg:max-w-5xl">
              <LinksLegais itens={['privacidade', 'termos']} className="justify-center" />
            </footer>
          </div>
        </PedidoProvider>
      </ContaProvider>
    </SiteProvider>
  )
}
