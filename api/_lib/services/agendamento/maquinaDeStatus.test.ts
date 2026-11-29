import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { acoesDisponiveis, transicao } from './maquinaDeStatus.ts'

function membro(papel: MembroEquipeDoc['papel']): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'M', email: 'm@x.com', papel, ativo: true, atende: true, horarios: [], folgas: [],
    permissoes: { recebeAvisos: false }, criadoEm: new Date(),
  }
}

function agendamento(status: StatusAgendamento, barbeiroId: ObjectId | null = null): AgendamentoDoc {
  const bloco = { pessoa: 'Eu', barbeiroId, inicio: new Date(), fim: new Date(), servicos: [] }
  return { _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId: 'c', status, blocos: [bloco], duracaoMin: 30, preco: 0, criadoEm: new Date() }
}

describe('transicao', () => {
  it.each([
    ['ACEITAR', 'PENDING_APPROVAL', 'CONFIRMED'],
    ['RECUSAR', 'PENDING_APPROVAL', 'CANCELLED'],
    ['CONCLUIR', 'CONFIRMED', 'COMPLETED'],
    ['FALTOU', 'CONFIRMED', 'NO_SHOW'],
    ['CANCELAR', 'CONFIRMED', 'CANCELLED'],
  ] as const)('%s em %s leva a %s', (acao, status, para) => {
    expect(transicao(acao, status)).toBe(para)
  })

  it.each([
    ['ACEITAR', 'CONFIRMED'],
    ['CONCLUIR', 'PENDING_APPROVAL'],
    ['FALTOU', 'COMPLETED'],
    ['CANCELAR', 'PENDING_APPROVAL'],
    ['CANCELAR', 'COMPLETED'],
    ['CANCELAR', 'CANCELLED'],
  ] as const)('%s não vale em %s', (acao, status) => expect(transicao(acao, status)).toBeNull())
})

describe('acoesDisponiveis', () => {
  it('admin e gerente fazem tudo que o status permite', () => {
    expect(acoesDisponiveis(membro('MANAGER'), agendamento('PENDING_APPROVAL'))).toEqual(['ACEITAR', 'RECUSAR'])
    expect(acoesDisponiveis(membro('ADMIN'), agendamento('CONFIRMED'))).toEqual(['CONCLUIR', 'FALTOU', 'CANCELAR'])
  })

  it('barbeiro opera os agendamentos dele; o de outro barbeiro não tem ações', () => {
    const joao = membro('BARBER')
    expect(acoesDisponiveis(joao, agendamento('PENDING_APPROVAL', joao._id))).toEqual(['ACEITAR', 'RECUSAR'])
    expect(acoesDisponiveis(joao, agendamento('CONFIRMED', new ObjectId()))).toEqual([])
  })
})
