import { useEffect } from 'react'
import { useSite } from '@/site/siteContext.ts'
import { PRIVACIDADE_BARBEARIA } from './conteudo/privacidadeBarbearia.ts'
import { TERMOS_BARBEARIA } from './conteudo/termosBarbearia.ts'
import { DocumentoLegal } from './DocumentoLegal.tsx'
import { preencherDocumento } from './preencher.ts'

const DOCUMENTOS = { privacidade: PRIVACIDADE_BARBEARIA, termos: TERMOS_BARBEARIA } as const

/** Documento no site do negócio, com o nome dele no texto e as cores do tema (claro ou escuro). */
export function PaginaLegalBarbearia({ qual }: { qual: keyof typeof DOCUMENTOS }) {
  const { site } = useSite()
  const documento = preencherDocumento(DOCUMENTOS[qual], { nome: site.nome })
  useEffect(() => {
    document.title = `${documento.titulo} | ${site.nome}`
    window.scrollTo(0, 0)
  }, [documento.titulo, site.nome])

  return <DocumentoLegal documento={documento} pele="app" />
}

export const PrivacidadeDaBarbearia = () => <PaginaLegalBarbearia qual="privacidade" />
export const TermosDaBarbearia = () => <PaginaLegalBarbearia qual="termos" />
