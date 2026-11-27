import { describe, expect, it } from 'vitest'
import { chaveVapidParaBytes, decidirAvisoDePush, type EntradaDoAvisoDePush } from './push.ts'

const PRONTO: EntradaDoAvisoDePush = { suportado: true, chaveConfigurada: true, permissao: 'default', inscrito: false, dispensado: false }

describe('decidirAvisoDePush', () => {
  it('oferece ativar quando dá para pedir a permissão', () => {
    expect(decidirAvisoDePush(PRONTO)).toBe('ativar')
  })

  it('não mostra nada sem suporte, sem chave, já inscrito ou dispensado', () => {
    expect(decidirAvisoDePush({ ...PRONTO, suportado: false })).toBe('nenhum')
    expect(decidirAvisoDePush({ ...PRONTO, chaveConfigurada: false })).toBe('nenhum')
    expect(decidirAvisoDePush({ ...PRONTO, inscrito: true, permissao: 'granted' })).toBe('nenhum')
    expect(decidirAvisoDePush({ ...PRONTO, dispensado: true })).toBe('nenhum')
  })

  it('avisa que está bloqueado quando o cliente negou antes', () => {
    expect(decidirAvisoDePush({ ...PRONTO, permissao: 'denied' })).toBe('bloqueado')
  })

  it('permissão concedida sem inscrição ainda pode ativar (a inscrição se perdeu)', () => {
    expect(decidirAvisoDePush({ ...PRONTO, permissao: 'granted' })).toBe('ativar')
  })
})

describe('chaveVapidParaBytes', () => {
  it('converte base64url em bytes, com os caracteres - e _ e sem preenchimento', () => {
    expect(Array.from(chaveVapidParaBytes('-_8'))).toEqual([251, 255])
    expect(Array.from(chaveVapidParaBytes('AQID'))).toEqual([1, 2, 3])
  })
})
