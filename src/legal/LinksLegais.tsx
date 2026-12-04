import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn.ts'

const LINKS = {
  privacidade: { para: '/privacidade', rotulo: 'Política de privacidade' },
  termos: { para: '/termos', rotulo: 'Termos de uso' },
  reembolso: { para: '/reembolso', rotulo: 'Cancelamento e reembolso' },
} as const

type Chave = keyof typeof LINKS

/** Trio (ou dupla) de links dos documentos, para qualquer rodapé. */
/** Na página do Eniv aberta em /eniv (fora do eniv.com.br), os links ficam sob /eniv para não cair nos documentos do negócio. */
const usePrefixo = (): string => (useLocation().pathname.startsWith('/eniv') ? '/eniv' : '')

export function LinksLegais({ itens, className }: { itens: readonly Chave[]; className?: string }) {
  const prefixo = usePrefixo()
  return (
    <nav aria-label="Documentos legais" className={cn('flex flex-wrap gap-x-5 gap-y-2', className)}>
      {itens.map((chave) => <Link key={chave} to={prefixo + LINKS[chave].para} className="underline-offset-2 hover:underline">{LINKS[chave].rotulo}</Link>)}
    </nav>
  )
}

/** Frase curta para junto de botões que coletam dados (agendar, entrar). É aviso, não caixa de seleção. */
export function AvisoLegal({ className }: { className?: string }) {
  return (
    <p className={cn('text-center text-xs leading-relaxed text-neutro-500', className)}>
      Ao continuar, você aceita os <Link to="/termos" className="underline">Termos de uso</Link> e a <Link to="/privacidade" className="underline">Política de privacidade</Link>.
    </p>
  )
}
