import { describe, expect, it } from 'vitest'
import { clienteVerificado, contatoDispensaConfirmacao, ehContaGoogle } from './verificacao.ts'

const NAVEGADOR = '11111111-1111-4111-8111-111111111111'
const conta = { clienteId: 'ana@x.com', contatoConfirmadoEm: null }
const navegadorSemConfirmar = { clienteId: NAVEGADOR, contatoConfirmadoEm: null }
const navegadorConfirmado = { clienteId: NAVEGADOR, contatoConfirmadoEm: new Date() }

describe('clienteVerificado (selo)', () => {
  it('só quem tem e-mail no banco é verificado', () => {
    expect(clienteVerificado(conta)).toBe(true)
  })

  it('a confirmação manual da barbearia não dá o selo', () => {
    expect(clienteVerificado(navegadorConfirmado)).toBe(false)
    expect(clienteVerificado(navegadorSemConfirmar)).toBe(false)
  })

  it('sem cadastro não é verificado', () => {
    expect(clienteVerificado(null)).toBe(false)
    expect(clienteVerificado(undefined)).toBe(false)
  })

  it('só e-mail conta como conta Google, UUID não', () => {
    expect(ehContaGoogle('ana@x.com')).toBe(true)
    expect(ehContaGoogle(NAVEGADOR)).toBe(false)
  })
})

describe('contatoDispensaConfirmacao (status e ações)', () => {
  it('dispensa para conta Google e para contato já confirmado pela barbearia', () => {
    expect(contatoDispensaConfirmacao(conta)).toBe(true)
    expect(contatoDispensaConfirmacao(navegadorConfirmado)).toBe(true)
  })

  it('não dispensa navegador sem confirmação nem cliente sem cadastro', () => {
    expect(contatoDispensaConfirmacao(navegadorSemConfirmar)).toBe(false)
    expect(contatoDispensaConfirmacao(null)).toBe(false)
  })
})
