import { describe, expect, it } from 'vitest'
import { itensVisiveisParaPapel } from './painelNav.ts'

const rotas = (papel: Parameters<typeof itensVisiveisParaPapel>[0]): string[] => itensVisiveisParaPapel(papel).map((item) => item.rota)

describe('itensVisiveisParaPapel', () => {
  it('admin vê o menu completo', () => {
    expect(rotas('ADMIN')).toEqual(['/painel', '/painel/clientes', '/painel/servicos', '/painel/equipe', '/painel/configuracao', '/painel/assinatura', '/painel/perfil'])
  })

  it('gerente vê Agenda, Clientes e Perfil', () => {
    expect(rotas('MANAGER')).toEqual(['/painel', '/painel/clientes', '/painel/perfil'])
  })

  it('barbeiro vê só Agenda e Perfil', () => {
    expect(rotas('BARBER')).toEqual(['/painel', '/painel/perfil'])
  })
})
