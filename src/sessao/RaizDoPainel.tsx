import { Outlet } from 'react-router-dom'
import { SiteProvider } from '@/site/SiteProvider.tsx'
import { SessaoProvider } from './SessaoProvider.tsx'

/** Raiz das rotas `/painel`: dá a sessão e o site (nome da barbearia) ao login e ao painel. */
export function RaizDoPainel() {
  return (
    <SiteProvider>
      <SessaoProvider>
        <Outlet />
      </SessaoProvider>
    </SiteProvider>
  )
}
