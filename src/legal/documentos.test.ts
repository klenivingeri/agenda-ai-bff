import { describe, expect, it } from 'vitest'
import { EMPRESA, PENDENTE, dadoPublicavel } from './dadosDaEmpresa.ts'
import { PRIVACIDADE_BARBEARIA } from './conteudo/privacidadeBarbearia.ts'
import { PRIVACIDADE_ENIV } from './conteudo/privacidadeEniv.ts'
import { REEMBOLSO_ENIV } from './conteudo/reembolsoEniv.ts'
import { TERMOS_BARBEARIA } from './conteudo/termosBarbearia.ts'
import { TERMOS_ENIV } from './conteudo/termosEniv.ts'
import { preencherDocumento, preencherTexto } from './preencher.ts'
import type { DocumentoLegal } from './tipos.ts'

const TODOS: Record<string, DocumentoLegal> = {
  'privacidade do Eniv': PRIVACIDADE_ENIV,
  'termos do Eniv': TERMOS_ENIV,
  'reembolso do Eniv': REEMBOLSO_ENIV,
  'privacidade da barbearia': PRIVACIDADE_BARBEARIA,
  'termos da barbearia': TERMOS_BARBEARIA,
}

const textoDe = (documento: DocumentoLegal): string => JSON.stringify(documento)

describe('documentos legais', () => {
  it.each(Object.entries(TODOS))('%s: ids das seções são únicos', (_nome, documento) => {
    const ids = documento.secoes.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(Object.entries(TODOS))('%s: todas as marcas {{campo}} são conhecidas', (_nome, documento) => {
    const preenchido = preencherDocumento(documento, { nome: 'Barbearia Teste' })
    expect(textoDe(preenchido)).not.toMatch(/\{\{/)
  })

  it('preencherTexto troca a marca e deixa a desconhecida à vista', () => {
    expect(preencherTexto('Olá, {{nome}} e {{x}}', { nome: 'Ana' })).toBe('Olá, Ana e {{x}}')
  })

  it('o nome do negócio entra no texto da barbearia', () => {
    const documento = preencherDocumento(PRIVACIDADE_BARBEARIA, { nome: 'Barbearia Teste' })
    expect(textoDe(documento)).toContain('Barbearia Teste')
  })

  it('dadoPublicavel esconde o que ainda é rascunho', () => {
    expect(dadoPublicavel(`${PENDENTE}: x]`)).toBeNull()
    expect(dadoPublicavel('Eniv Ltda')).toBe('Eniv Ltda')
  })
})

/** Trava de publicação: falha de propósito até o nome do responsável e o foro (o documento é opcional) serem preenchidos em `dadosDaEmpresa.ts`. */
describe('dados da empresa', () => {
  it.each(Object.entries(EMPRESA).filter(([campo]) => campo !== 'documento'))('%s está preenchido', (_campo, valor) => {
    expect(valor.startsWith(PENDENTE)).toBe(false)
  })
})
