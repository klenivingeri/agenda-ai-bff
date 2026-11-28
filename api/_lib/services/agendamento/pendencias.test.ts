import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { contarPendencias, recebeAvisos } from './pendencias.ts'

function membro(papel: MembroEquipeDoc['papel'], recebeAvisosPermissao = false): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'M', email: 'm@x.com', senhaHash: 'x', papel, ativo: true, atende: true, horarios: [], folgas: [],
    permissoes: { recebeAvisos: recebeAvisosPermissao, confirmaContato: false }, criadoEm: new Date(),
  }
}

const agendamento = (clienteId: string, status: StatusAgendamento = 'CONFIRMED'): AgendamentoDoc => ({
  _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId, status, blocos: [], duracaoMin: 30, preco: 0, criadoEm: new Date(),
})

const cliente = (clienteId: string, confirmado: boolean): ClienteDoc => ({
  _id: new ObjectId(), tenant: 't', clienteId, nome: 'C', telefoneCifrado: 'x', contatoConfirmadoEm: confirmado ? new Date() : null, contatoConfirmadoPor: null, criadoEm: new Date(),
})

describe('recebeAvisos', () => {
  it('admin e gerente por cargo; barbeiro só com a permissão', () => {
    expect([recebeAvisos(membro('ADMIN')), recebeAvisos(membro('MANAGER')), recebeAvisos(membro('BARBER')), recebeAvisos(membro('BARBER', true))]).toEqual([true, true, false, true])
  })
})

describe('contarPendencias', () => {
  const clientes = [cliente('novo', false), cliente('antigo', true)]

  it('conta os ativos de clientes com contato não confirmado, e só eles', () => {
    const ativos = [agendamento('novo', 'AWAITING_CONTACT'), agendamento('novo', 'PENDING_APPROVAL'), agendamento('antigo'), agendamento('antigo', 'PENDING_APPROVAL')]
    expect(contarPendencias(ativos, clientes, 'PRECISA_CONFIRMAR_CONTATO')).toBe(2)
  })

  it('com a notificação em "todos", o que espera aprovação ou contato também conta', () => {
    const ativos = [agendamento('novo', 'AWAITING_CONTACT'), agendamento('antigo'), agendamento('antigo', 'PENDING_APPROVAL')]
    expect(contarPendencias(ativos, clientes, 'TODOS')).toBe(2)
  })

  it('cliente sem cadastro conta como não confirmado', () => {
    expect(contarPendencias([agendamento('sumiu')], [], 'PRECISA_CONFIRMAR_CONTATO')).toBe(1)
  })
})
