import { Link, useLocation } from 'react-router-dom'
import { CalendarCheck } from 'lucide-react'
import { AlternarTema } from '@/components/AlternarTema.tsx'
import { LinkDeIcone } from '@/components/ui/LinkDeIcone.tsx'
import { useSite } from '@/site/siteContext.ts'

function NavegacaoDaConta() {
  return (
    <nav aria-label="Conta" className="flex items-center">
      <LinkDeIcone para="/meus-agendamentos" rotulo="Meus agendamentos">
        <CalendarCheck aria-hidden="true" className="h-5 w-5" />
      </LinkDeIcone>
      <AlternarTema />
    </nav>
  )
}

function Marca() {
  const { site } = useSite()

  return (
    <Link to="/" className="flex min-w-0 items-center gap-2 text-lg font-bold text-text-default">
      <img src="/api/site/marca/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 flex-none rounded-xl" />
      <span className="truncate">{site.nome}</span>
    </Link>
  )
}

export function CabecalhoCliente() {
  const naHome = useLocation().pathname === '/'
  const aparencia = naHome ? '' : 'border-b border-neutro-200 bg-bg-component/90 backdrop-blur'

  return (
    <header className={`sticky top-0 z-10 ${aparencia}`}>
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4">
        {naHome ? <span /> : <Marca />}
        <NavegacaoDaConta />
      </div>
    </header>
  )
}
