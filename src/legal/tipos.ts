/** Um documento legal é só dado: o desenho fica em `DocumentoLegal.tsx`. Os textos usam marcas `{{campo}}` (ver `preencher.ts`). */
export interface SecaoLegal {
  id: string
  titulo: string
  paragrafos: readonly string[]
  itens?: readonly string[]
}

export interface DocumentoLegal {
  titulo: string
  atualizadoEm: string
  /** "Em resumo": 3 a 5 frases em linguagem simples, no topo da folha. */
  resumo: readonly string[]
  /** Termos numeram as cláusulas, porque a numeração é referência ("cláusula 4"). */
  numerada?: boolean
  secoes: readonly SecaoLegal[]
}

export type CamposDoTexto = Readonly<Record<string, string>>
