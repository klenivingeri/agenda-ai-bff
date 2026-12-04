import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { MarcaDoEniv } from '@/pages/eniv/Cabecalho.tsx'
import { Rodape } from '@/pages/eniv/FimDaPagina.tsx'
import { PRIVACIDADE_ENIV } from './conteudo/privacidadeEniv.ts'
import { REEMBOLSO_ENIV } from './conteudo/reembolsoEniv.ts'
import { TERMOS_ENIV } from './conteudo/termosEniv.ts'
import { DocumentoLegal } from './DocumentoLegal.tsx'
import { preencherDocumento } from './preencher.ts'

const DOCUMENTOS = {
  privacidade: PRIVACIDADE_ENIV,
  termos: TERMOS_ENIV,
  reembolso: REEMBOLSO_ENIV,
} as const

type Qual = keyof typeof DOCUMENTOS

function Cabecalho() {
  return (
    <header className="border-b border-white/10 bg-neutral-950">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link to="/" aria-label="Eniv, início"><MarcaDoEniv /></Link>
        <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-neutral-300 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-300">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Voltar ao início
        </Link>
      </div>
    </header>
  )
}

/** Documento do Eniv sobre o fundo escuro fixo da página da empresa. */
export function PaginaLegalEniv({ qual }: { qual: Qual }) {
  const documento = preencherDocumento(DOCUMENTOS[qual], {})
  useEffect(() => {
    document.title = `${documento.titulo} | Eniv`
    window.scrollTo(0, 0)
  }, [documento.titulo])

  return (
    <div className="min-h-dvh bg-neutral-950 text-neutral-100">
      <Cabecalho />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-12">
        <DocumentoLegal documento={documento} pele="papel" />
      </main>
      <Rodape />
    </div>
  )
}

export const PrivacidadeDoEniv = () => <PaginaLegalEniv qual="privacidade" />
export const TermosDoEniv = () => <PaginaLegalEniv qual="termos" />
export const ReembolsoDoEniv = () => <PaginaLegalEniv qual="reembolso" />
