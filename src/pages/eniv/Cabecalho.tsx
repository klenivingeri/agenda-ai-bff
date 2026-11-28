import { MessageCircle } from 'lucide-react'
import { BotaoDeLink } from './blocos.tsx'

const LINKS = [
  { href: '#como-funciona', rotulo: 'Como funciona' },
  { href: '#painel', rotulo: 'Painel' },
  { href: '#recursos', rotulo: 'Recursos' },
  { href: '#seguranca', rotulo: 'Segurança' },
] as const

/** O logo do Eniv é o ícone padrão do sistema (o que um negócio sem marca própria também usa). */
export function MarcaDoEniv({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/api/site/marca/icon-192.png" alt="" className={`${className} rounded-xl`} />
      <span className="text-xl font-extrabold tracking-tight text-white">Eniv</span>
    </span>
  )
}

export function Cabecalho({ orcamento }: { orcamento: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-neutral-950/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <a href="#topo" aria-label="Eniv, início"><MarcaDoEniv /></a>
        <nav aria-label="Seções da página" className="hidden items-center gap-7 lg:flex">
          {LINKS.map((link) => <a key={link.href} href={link.href} className="text-sm font-medium text-neutral-300 transition hover:text-white">{link.rotulo}</a>)}
        </nav>
        <BotaoDeLink href={orcamento} target="_blank" rel="noreferrer" className="min-h-10 px-5 text-sm">
          <MessageCircle aria-hidden="true" className="h-4 w-4" /> Pedir orçamento
        </BotaoDeLink>
      </div>
    </header>
  )
}
