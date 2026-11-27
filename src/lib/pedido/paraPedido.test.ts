import { describe, expect, it } from 'vitest'
import { montarPedidoDeAgendamento } from './paraPedido.ts'
import type { RascunhoDoPedido } from './tipos.ts'

const rascunho: RascunhoDoPedido = {
  pessoas: [
    { id: 'p1', nome: 'Eu', itens: [{ servicoId: 'a'.repeat(24), respostas: { tam: 1 } }] },
    { id: 'p2', nome: 'Pessoa 2', itens: [] },
  ],
  barbeiroId: null,
  horario: { inicio: '2026-11-22T12:00:00.000Z', hora: '09:00', barbeiroId: 'b'.repeat(24) },
}

describe('montarPedidoDeAgendamento', () => {
  it('leva início, barbeiro e só as pessoas com serviço', () => {
    expect(montarPedidoDeAgendamento(rascunho, 'Carlos', '5511999998888')).toEqual({
      nome: 'Carlos', telefone: '5511999998888', inicio: '2026-11-22T12:00:00.000Z', barbeiroId: 'b'.repeat(24),
      pessoas: [{ nome: 'Eu', itens: [{ servicoId: 'a'.repeat(24), respostas: { tam: 1 } }] }],
    })
  })

  it('sem horário escolhido não há pedido', () => {
    expect(montarPedidoDeAgendamento({ ...rascunho, horario: null }, 'Carlos', '5511999998888')).toBeNull()
  })
})
