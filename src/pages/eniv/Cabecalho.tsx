import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { BotaoDeLink } from './blocos.tsx'
import logoDoEniv from './logo-eniv.svg'

const LINKS = [
  { href: '#como-funciona', rotulo: 'Como funciona' },
  { href: '#painel', rotulo: 'Painel' },
  { href: '#recursos', rotulo: 'Recursos' },
  { href: '#seguranca', rotulo: 'Segurança' },
  { href: '#planos', rotulo: 'Planos' },
] as const

/** O logotipo do Eniv (o nome, com o check no lugar do "v"), com o texto branco para o fundo escuro da página. `className` define a altura; a largura acompanha. */
export function MarcaDoEniv({ className = 'h-10' }: { className?: string }) {
  return <img src={logoDoEniv} alt="Eniv" className={className} />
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
          <IconeWhatsapp className="h-4 w-4 fill-current" /> Pedir orçamento
        </BotaoDeLink>
      </div>
    </header>
  )
}
