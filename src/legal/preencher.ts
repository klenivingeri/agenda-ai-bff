import { ATUALIZACAO_DOS_DOCUMENTOS, EMPRESA } from './dadosDaEmpresa.ts'
import type { CamposDoTexto, DocumentoLegal, SecaoLegal } from './tipos.ts'

export const CAMPOS_DA_EMPRESA: CamposDoTexto = {
  empresa: EMPRESA.nome,
  responsavel: EMPRESA.responsavel,
  identificacao: EMPRESA.documento ? `${EMPRESA.responsavel}, ${EMPRESA.documento}` : EMPRESA.responsavel,
  email: EMPRESA.email,
  emailDePrivacidade: EMPRESA.emailDePrivacidade,
  foro: EMPRESA.foro,
  atualizadoEm: ATUALIZACAO_DOS_DOCUMENTOS,
}

/** Troca cada `{{campo}}` pelo valor; campo desconhecido fica como está, para o teste apontar o erro. */
export function preencherTexto(texto: string, campos: CamposDoTexto): string {
  return texto.replace(/\{\{(\w+)\}\}/g, (marca, campo: string) => campos[campo] ?? marca)
}

function preencherSecao(secao: SecaoLegal, campos: CamposDoTexto): SecaoLegal {
  return {
    ...secao,
    titulo: preencherTexto(secao.titulo, campos),
    paragrafos: secao.paragrafos.map((p) => preencherTexto(p, campos)),
    itens: secao.itens?.map((i) => preencherTexto(i, campos)),
  }
}

export function preencherDocumento(documento: DocumentoLegal, campos: CamposDoTexto): DocumentoLegal {
  const todos = { ...CAMPOS_DA_EMPRESA, ...campos }
  return {
    ...documento,
    titulo: preencherTexto(documento.titulo, todos),
    atualizadoEm: ATUALIZACAO_DOS_DOCUMENTOS,
    resumo: documento.resumo.map((r) => preencherTexto(r, todos)),
    secoes: documento.secoes.map((s) => preencherSecao(s, todos)),
  }
}
