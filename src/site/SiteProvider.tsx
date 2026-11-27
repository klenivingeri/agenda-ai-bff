import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { Splash } from '@/components/ui/Splash.tsx'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { buscarSitePublico, guardarSiteEmCache, lerSiteEmCache } from '@/services/siteService.ts'
import { storage } from '@/services/storageService.ts'
import { ContextoSite } from './siteContext.ts'

function TelaDeErro({ mensagem, aoTentarDeNovo }: { mensagem: string; aoTentarDeNovo: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4">
      <ErrorState mensagem={mensagem} aoTentarDeNovo={aoTentarDeNovo} />
    </div>
  )
}

/**
 * Busca o site público (aparência, aviso, horários e catálogo) uma vez e entrega às páginas do cliente.
 * Abre na hora com a cópia guardada no navegador, quando há, e troca pela do servidor ao chegar. Sem cópia,
 * mostra o splash; se o servidor falha e não há cópia, mostra o erro com "Tentar de novo".
 */
export function SiteProvider({ children }: { children: ReactNode }) {
  const { estado, tentarDeNovo } = useRecurso(buscarSitePublico)
  const [copia] = useState(() => lerSiteEmCache(storage))
  const doServidor = estado.situacao === 'pronto' ? estado.dados : null
  const site = doServidor ?? copia
  const nome = site?.nome

  useEffect(() => {
    if (nome) document.title = nome
  }, [nome])
  useEffect(() => {
    if (doServidor) guardarSiteEmCache(storage, doServidor)
  }, [doServidor])

  const valor = useMemo(() => (site ? { site, confirmado: doServidor !== null } : null), [site, doServidor])

  if (valor) return <ContextoSite.Provider value={valor}>{children}</ContextoSite.Provider>
  if (estado.situacao === 'erro') return <TelaDeErro mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />
  return <Splash />
}
