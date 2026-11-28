import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../shared/contracts.ts'
import type { AgendamentoDoc } from '../models/documentos.ts'
import { calcularEstatisticasDoMembro } from './estatisticasDoMembro.ts'

const FUSO = 'America/Sao_Paulo'
const HOJE = '2026-11-22'
const CORTE = new ObjectId()
const ANA = new ObjectId()
const BIA = new ObjectId()

/** Um bloco de um corte (R$ 40) feito por `barbeiro` ao meio-dia (Brasília) de `dia`. */
function atendimento(dia: string, barbeiro: ObjectId | null, status: StatusAgendamento = 'COMPLETED'): AgendamentoDoc {
  const inicio = new Date(`${dia}T15:00:00Z`)
  const servicos = [{ servicoId: CORTE, nome: 'Corte', preco: 40, duracaoMin: 30, respostas: [] }]
  const blocos = [{ pessoa: 'P', barbeiroId: barbeiro, inicio, fim: new Date(inicio.getTime() + 1_800_000), servicos }]
  return { _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId: 'c', status, blocos, duracaoMin: 30, preco: 40, criadoEm: inicio }
}

const calcular = (agendamentos: AgendamentoDoc[], membro: ObjectId) => calcularEstatisticasDoMembro(agendamentos, membro.toHexString(), HOJE, FUSO)

describe('estatísticas de um membro', () => {
  it('conta só os concluídos dele, por dia, com quantidade e receita', () => {
    const resultado = calcular(
      [atendimento('2026-11-20', ANA), atendimento('2026-11-20', ANA), atendimento('2026-11-21', ANA), atendimento('2026-11-20', BIA), atendimento('2026-11-20', null), atendimento('2026-11-21', ANA, 'CANCELLED'), atendimento('2026-11-21', ANA, 'CONFIRMED')],
      ANA,
    )
    const id = CORTE.toHexString()
    expect(resultado.dias).toEqual([
      { dia: '2026-11-20', servicoId: id, quantidade: 2, receita: 80 },
      { dia: '2026-11-21', servicoId: id, quantidade: 1, receita: 40 },
    ])
    expect(resultado.servicos).toEqual([{ servicoId: id, nome: 'Corte' }])
  })

  it('um concluído com data futura entra em hoje, e antes do detalhe fica de fora', () => {
    const resultado = calcular([atendimento('2026-11-30', ANA), atendimento('2026-07-10', ANA)], ANA)
    expect(resultado.dias.map((linha) => linha.dia)).toEqual([HOJE])
  })

  it('sem atendimento do membro, nada vem; meses fica vazio e desde é o início do detalhe', () => {
    const resultado = calcular([atendimento('2026-11-20', BIA)], ANA)
    expect([resultado.dias, resultado.servicos, resultado.meses]).toEqual([[], [], []])
    expect([resultado.desde, resultado.desdeDoDetalhe]).toEqual(['2026-09-01', '2026-09-01'])
  })
})
