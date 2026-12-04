import { cn } from '@/lib/cn.ts'
import { IndiceDoDocumento } from './IndiceDoDocumento.tsx'
import type { DocumentoLegal as Documento, SecaoLegal } from './tipos.ts'

/** Duas peles para a mesma folha: papel claro sobre a página escura do Eniv, ou os tokens do tema do negócio. */
const PELES = {
  papel: {
    indice: 'text-neutral-300 hover:bg-white/10 hover:text-white focus-visible:outline-teal-300',
    painel: 'bg-white/5 text-neutral-200 ring-1 ring-white/10',
    folha: 'bg-[#faf8f4] text-neutral-900',
    suave: 'bg-neutral-900/[0.04] ring-neutral-900/10',
    link: 'text-teal-800 underline decoration-teal-800/40 underline-offset-2 hover:decoration-teal-800',
    mudo: 'text-neutral-600',
    ancora: 'scroll-mt-24',
  },
  app: {
    indice: 'text-neutro-600 hover:bg-bg-destaque hover:text-text-default focus-visible:outline-brand-default',
    painel: 'bg-bg-component text-text-default ring-1 ring-neutro-200',
    folha: 'bg-bg-component text-text-default',
    suave: 'bg-bg-destaque ring-neutro-200',
    link: 'underline underline-offset-2',
    mudo: 'text-neutro-600',
    ancora: 'scroll-mt-20',
  },
} as const

export type PeleDoDocumento = keyof typeof PELES

function Secao({ secao, numero, pele }: { secao: SecaoLegal; numero?: number; pele: PeleDoDocumento }) {
  return (
    <section id={secao.id} className={cn('pt-8', PELES[pele].ancora)}>
      <h2 className="text-xl font-bold leading-snug tracking-tight">{numero ? `${numero}. ` : ''}{secao.titulo}</h2>
      {secao.paragrafos.map((p) => <p key={p} className="mt-3">{p}</p>)}
      {secao.itens && <ul className="mt-3 list-disc space-y-2 pl-6 marker:text-current/50">{secao.itens.map((item) => <li key={item}>{item}</li>)}</ul>}
    </section>
  )
}

function Resumo({ resumo, pele }: { resumo: readonly string[]; pele: PeleDoDocumento }) {
  return (
    <aside aria-labelledby="em-resumo" className={cn('mt-6 rounded-xl p-5 ring-1', PELES[pele].suave)}>
      <h2 id="em-resumo" className="text-base font-bold">Em resumo</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">{resumo.map((linha) => <li key={linha}>{linha}</li>)}</ul>
    </aside>
  )
}

function Folha({ documento, pele }: { documento: Documento; pele: PeleDoDocumento }) {
  const { folha, mudo } = PELES[pele]
  return (
    <article className={cn('min-w-0 rounded-2xl px-5 py-8 font-serif text-[1.0625rem] leading-[1.7] shadow-xl sm:px-10 sm:py-12', folha)}>
      <header>
        <h1 className="font-sans text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{documento.titulo}</h1>
        <p className={cn('mt-2 font-sans text-sm', mudo)}>Atualizado em {documento.atualizadoEm}</p>
      </header>
      <div className="max-w-[68ch]">
        <Resumo resumo={documento.resumo} pele={pele} />
        {documento.secoes.map((secao, posicao) => <Secao key={secao.id} secao={secao} pele={pele} numero={documento.numerada ? posicao + 1 : undefined} />)}
      </div>
    </article>
  )
}

/** A folha do documento com o índice ao lado. Quem chama decide a pele e já entrega o texto preenchido. */
export function DocumentoLegal({ documento, pele }: { documento: Documento; pele: PeleDoDocumento }) {
  const { indice, painel } = PELES[pele]
  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10">
      <div><IndiceDoDocumento secoes={documento.secoes} classeDoLink={indice} classeDoPainel={painel} /></div>
      <Folha documento={documento} pele={pele} />
    </div>
  )
}
