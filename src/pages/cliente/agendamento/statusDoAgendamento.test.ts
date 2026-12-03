import { describe, expect, it } from 'vitest'
import type { AgendamentoDto, StatusAgendamento } from '../../../../shared/contracts.ts'
import { separarAgendamentos } from './statusDoAgendamento.ts'

function agendamento(codigo: string, status: StatusAgendamento, inicio: string, extra: Partial<AgendamentoDto> = {}): AgendamentoDto {
  const fim = new Date(new Date(inicio).getTime() + 30 * 60_000).toISOString()
  const servicos = [{ servicoId: 'a'.repeat(24), nome: 'Cabelo', preco: 40, duracaoMin: 30, respostas: [] }]
  return { codigo, status, inicio, fim, duracaoMin: 30, preco: 40, criadoEm: inicio, blocos: [{ pessoa: 'Eu', barbeiroId: null, barbeiroNome: 'João', inicio, fim, servicos }], bloqueio: false, ...extra }
}

const AGORA = new Date('2026-11-21T15:00:00Z')

describe('separarAgendamentos', () => {
  it('põe os ativos futuros em Próximos (do mais cedo ao mais tarde) e o resto no Histórico', () => {
    const lista = [
      agendamento('TARDE2', 'CONFIRMED', '2026-11-25T12:00:00Z'),
      agendamento('CEDO22', 'PENDING_APPROVAL', '2026-11-22T12:00:00Z'),
      agendamento('CANCEL', 'CANCELLED', '2026-11-23T12:00:00Z'),
      agendamento('PASSAD', 'CONFIRMED', '2026-11-20T12:00:00Z'),
      agendamento('FEITO2', 'COMPLETED', '2026-11-19T12:00:00Z'),
    ]
    const { proximos, historico } = separarAgendamentos(lista, AGORA)
    expect(proximos.map((item) => item.codigo)).toEqual(['CEDO22', 'TARDE2'])
    expect(historico.map((item) => item.codigo)).toEqual(['CANCEL', 'PASSAD', 'FEITO2'])
  })
})
