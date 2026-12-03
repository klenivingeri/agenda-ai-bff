import type { ReactNode } from 'react'

interface PageHeaderProps {
  titulo: string
  descricao?: string
  acoes?: ReactNode
  /** As ações nunca caem para a linha de baixo (devem encolher ou rolar sozinhas, como as pílulas). */
  semQuebra?: boolean
}

const Titulo = ({ texto }: { texto: string }) => <h1 className="text-2xl font-extrabold tracking-tight text-text-default">{texto}</h1>
const BarraDaMarca = () => <div aria-hidden="true" className="mt-2 h-1 w-16 rounded-full bg-brand-default" />

function ComDescricao({ titulo, descricao, acoes }: Required<Pick<PageHeaderProps, 'titulo' | 'descricao'>> & Pick<PageHeaderProps, 'acoes'>) {
  return (
    <header className="mb-4">
      <div className="flex items-center justify-between gap-3">
        <Titulo texto={titulo} />
        {acoes}
      </div>
      <BarraDaMarca />
      <p className="mt-2 text-sm text-neutro-500">{descricao}</p>
    </header>
  )
}

/**
 * Título da página, com a barra da marca embaixo, e as ações da tela (botões) à direita. Com descrição, as ações ficam na linha do
 * título e a descrição vem embaixo, na largura toda: o botão não mexe no texto. Sem descrição, as ações alinham pela base do bloco.
 */
export function PageHeader({ titulo, descricao, acoes, semQuebra = false }: PageHeaderProps) {
  if (descricao) return <ComDescricao titulo={titulo} descricao={descricao} acoes={acoes} />
  return (
    <header className={`mb-4 flex items-end justify-between gap-3 ${semQuebra ? 'flex-nowrap' : 'flex-wrap'}`}>
      <div className="shrink-0">
        <Titulo texto={titulo} />
        <BarraDaMarca />
      </div>
      {acoes}
    </header>
  )
}
