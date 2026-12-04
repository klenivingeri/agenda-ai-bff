/**
 * Fonte única dos dados da empresa que aparecem nos documentos e no rodapé.
 * Enquanto houver `[PREENCHER` aqui, o teste `documentos.test.ts` falha de propósito: é a trava antes de publicar.
 */
export const EMPRESA = {
  nome: 'Eniv',
  /** Quem opera o Eniv. Pessoa física: nome completo. Se virar MEI ou empresa, troque pelo nome empresarial. */
  responsavel: 'Erick Kleniving',
  /** Opcional. Mascarado de propósito: a página é pública, então o CPF inteiro nunca entra aqui. Com o MEI, troque pelo CNPJ. */
  documento: 'CPF ***.592.568-** (número completo disponível a quem pedir por e-mail)',
  email: 'suporteeniv@gmail.com',
  emailDePrivacidade: 'suporteeniv@gmail.com',
  foro: '[PREENCHER: comarca do foro]',
} as const

export const ATUALIZACAO_DOS_DOCUMENTOS = '3 de dezembro de 2026'

export const PENDENTE = '[PREENCHER'

/** Campos preenchidos de verdade (sem a marca de pendência), para o rodapé não mostrar texto de rascunho. */
export function dadoPublicavel(valor: string): string | null {
  return valor.startsWith(PENDENTE) ? null : valor
}
