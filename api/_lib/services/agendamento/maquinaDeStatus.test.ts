import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../../shared/contracts.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { acoesDisponiveis, transicao } from './maquinaDeStatus.ts'

function membro(papel: MembroEquipeDoc['papel'], confirmaContato = false): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant: 't', nome: 'M', email: 'm@x.com', senhaHash: 'x', papel, ativo: true, atende: true, horarios: [], folgas: [],
    permissoes: { recebeAvisos: false, confirmaContato }, criadoEm: new Date(),
  }
}

function agendamento(status: StatusAgendamento, barbeiroId: ObjectId | null = null): AgendamentoDoc {
  const bloco = { pessoa: 'Eu', barbeiroId, inicio: new Date(), fim: new Date(), servicos: [] }
  return { _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId: 'c', status, blocos: [bloco], duracaoMin: 30, preco: 0, criadoEm: new Date() }
}

describe('transicao', () => {
  it.each([
    ['CONFIRMAR_CONTATO', 'AWAITING_CONTACT', false, 'CONFIRMED', true],
    ['ACEITAR', 'PENDING_APPROVAL', false, 'CONFIRMED', true],
    ['ACEITAR', 'PENDING_APPROVAL', true, 'CONFIRMED', false],
    ['RECUSAR', 'PENDING_APPROVAL', false, 'CANCELLED', false],
    ['CONCLUIR', 'CONFIRMED', true, 'COMPLETED', false],
    ['FALTOU', 'CONFIRMED', true, 'NO_SHOW', false],
    ['CANCELAR', 'AWAITING_CONTACT', false, 'CANCELLED', false],
    ['CANCELAR', 'CONFIRMED', true, 'CANCELLED', false],
  ] as const)('%s em %s (contato=%s) leva a %s', (acao, status, contato, para, confirmaContato) => {
    expect(transicao(acao, status, contato)).toEqual({ para, confirmaContato })
  })

  it.each([
    ['CONFIRMAR_CONTATO', 'CONFIRMED'],
    ['ACEITAR', 'AWAITING_CONTACT'],
    ['CONCLUIR', 'AWAITING_CONTACT'],
    ['FALTOU', 'COMPLETED'],
    ['CANCELAR', 'PENDING_APPROVAL'],
    ['CANCELAR', 'COMPLETED'],
    ['CANCELAR', 'CANCELLED'],
  ] as const)('%s não vale em %s', (acao, status) => expect(transicao(acao, status, true)).toBeNull())
})

describe('acoesDisponiveis', () => {
  it('admin e gerente fazem tudo que o status permite', () => {
    expect(acoesDisponiveis(membro('MANAGER'), agendamento('AWAITING_CONTACT'), false)).toEqual(['CONFIRMAR_CONTATO', 'CANCELAR'])
    expect(acoesDisponiveis(membro('ADMIN'), agendamento('CONFIRMED'), true)).toEqual(['CONCLUIR', 'FALTOU', 'CANCELAR'])
  })

  it('barbeiro sem permissão vê o agendamento dele mas não confirma contato nem aceita cliente sem contato', () => {
    const joao = membro('BARBER')
    expect(acoesDisponiveis(joao, agendamento('AWAITING_CONTACT', joao._id), false)).toEqual(['CANCELAR'])
    expect(acoesDisponiveis(joao, agendamento('PENDING_APPROVAL', joao._id), false)).toEqual(['RECUSAR'])
    expect(acoesDisponiveis(joao, agendamento('PENDING_APPROVAL', joao._id), true)).toEqual(['ACEITAR', 'RECUSAR'])
  })

  it('barbeiro com a permissão confirma contato; agendamento de outro barbeiro não tem ações', () => {
    const joao = membro('BARBER', true)
    expect(acoesDisponiveis(joao, agendamento('AWAITING_CONTACT', joao._id), false)).toContain('CONFIRMAR_CONTATO')
    expect(acoesDisponiveis(joao, agendamento('CONFIRMED', new ObjectId()), true)).toEqual([])
  })
})
