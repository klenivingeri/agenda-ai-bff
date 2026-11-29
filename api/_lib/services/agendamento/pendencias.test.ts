import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { contarPendencias, recebeAvisos } from './pendencias.ts'

function membro(papel: MembroEquipeDoc['papel'], recebeAvisosPermissao = false): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'M', email: 'm@x.com', papel, ativo: true, atende: true, horarios: [], folgas: [],
    permissoes: { recebeAvisos: recebeAvisosPermissao }, criadoEm: new Date(),
  }
}

const agendamento = (status: StatusAgendamento): AgendamentoDoc => ({
  _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId: 'c', status, blocos: [], duracaoMin: 30, preco: 0, criadoEm: new Date(),
})

describe('recebeAvisos', () => {
  it('admin e gerente por cargo; barbeiro só com a permissão', () => {
    expect([recebeAvisos(membro('ADMIN')), recebeAvisos(membro('MANAGER')), recebeAvisos(membro('BARBER')), recebeAvisos(membro('BARBER', true))]).toEqual([true, true, false, true])
  })
})

describe('contarPendencias', () => {
  it('conta só o que espera o "Aceitar" da equipe', () => {
    expect(contarPendencias([agendamento('PENDING_APPROVAL'), agendamento('CONFIRMED'), agendamento('PENDING_APPROVAL')])).toBe(2)
  })

  it('sem agendamento esperando, é zero', () => {
    expect(contarPendencias([agendamento('CONFIRMED')])).toBe(0)
  })
})
