import { describe, expect, it } from 'vitest'
import { PAGINAS_DO_PAINEL, papelPodeAcessar } from './permissoes.ts'

describe('papelPodeAcessar', () => {
  it('admin acessa todas as páginas', () => {
    expect(PAGINAS_DO_PAINEL.every((pagina) => papelPodeAcessar('ADMIN', pagina))).toBe(true)
  })

  it('gerente acessa agenda, clientes e perfil; barbeiro, só agenda e perfil', () => {
    const liberadas = (papel: 'MANAGER' | 'BARBER') => PAGINAS_DO_PAINEL.filter((pagina) => papelPodeAcessar(papel, pagina))
    expect(liberadas('MANAGER')).toEqual(['agenda', 'clientes', 'perfil'])
    expect(liberadas('BARBER')).toEqual(['agenda', 'perfil'])
  })
})
