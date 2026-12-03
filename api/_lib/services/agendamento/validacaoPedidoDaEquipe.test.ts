import { describe, expect, it } from 'vitest'
import { lerPedidoDaEquipe } from './validacaoPedidoDaEquipe.ts'

const UUID = '3f2b8c1e-9a4d-4e6b-8c7a-1d2e3f4a5b6c'

function pedidoCom(clienteId: unknown) {
  return { agendamentos: [{ nome: 'Lucas Oliveira', telefone: '', clienteId, data: '2026-12-10', hora: '09:00', barbeiroId: 'a'.repeat(24), itens: [{ servicoId: 'b'.repeat(24), respostas: {} }] }] }
}

describe('lerPedidoDaEquipe: clienteId', () => {
  it('aceita o ID do navegador (UUID) e o da conta Google (conta-UUID)', () => {
    expect(lerPedidoDaEquipe(pedidoCom(UUID)).agendamentos[0]?.clienteId).toBe(UUID)
    expect(lerPedidoDaEquipe(pedidoCom(`conta-${UUID}`)).agendamentos[0]?.clienteId).toBe(`conta-${UUID}`)
  })

  it('rejeita o que não é nenhum dos dois formatos', () => {
    expect(() => lerPedidoDaEquipe(pedidoCom('conta-ana'))).toThrow()
  })
})
