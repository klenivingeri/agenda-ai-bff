import { describe, expect, it } from 'vitest'
import { loginObrigatorioParaAgendar } from './loginParaAgendar.ts'

const site = (exige: boolean, googleClientId: string) => ({
  configuracao: { exigeLoginParaAgendar: exige },
  integracoes: { googleClientId, vapidPublicKey: '' },
}) as Parameters<typeof loginObrigatorioParaAgendar>[0]

describe('loginObrigatorioParaAgendar', () => {
  it('exige quando o admin ligou e o login Google está configurado', () => {
    expect(loginObrigatorioParaAgendar(site(true, 'abc.apps.googleusercontent.com'))).toBe(true)
  })

  it('não exige quando o admin deixou desligado', () => {
    expect(loginObrigatorioParaAgendar(site(false, 'abc.apps.googleusercontent.com'))).toBe(false)
  })

  it('não exige sem login configurado, para não travar a barbearia', () => {
    expect(loginObrigatorioParaAgendar(site(true, ''))).toBe(false)
  })
})
