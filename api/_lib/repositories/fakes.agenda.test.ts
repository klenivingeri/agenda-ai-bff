import { describe, expect, it } from 'vitest'
import type { AgendamentoDoc } from '../models/documentos.ts'
import { ObjectId } from '../models/objectId.ts'
import { FakeRepositorios } from './fakes.ts'

/** Mesmos cenários de `postgres/agenda.integration.test.ts`: as duas implementações precisam responder igual. */
function agendamento(tenant: string, codigo: string, inicio: string, status: AgendamentoDoc['status'], clienteId = 'c1'): AgendamentoDoc {
  const fim = new Date(new Date(inicio).getTime() + 30 * 60_000)
  const servicos = [{ servicoId: new ObjectId(), nome: 'Cabelo', preco: 40, duracaoMin: 30, respostas: [] }]
  return { _id: new ObjectId(), tenant, codigo, clienteId, status, blocos: [{ pessoa: 'Eu', barbeiroId: null, inicio: new Date(inicio), fim, servicos }], duracaoMin: 30, preco: 40, criadoEm: new Date('2026-11-01T10:00:00Z') }
}

const DIA = { de: new Date('2026-11-22T03:00:00Z'), ate: new Date('2026-11-23T03:00:00Z') }

describe('FakeRepositorioAgenda: consultas enxutas do painel', () => {
  it('início das pendências: só PENDING_APPROVAL que terminam depois do instante', async () => {
    const { agenda } = new FakeRepositorios()
    agenda.itens.push(
      agendamento('t', 'ACABOU', '2026-11-22T12:00:00.000Z', 'PENDING_APPROVAL'),
      agendamento('t', 'FUTURO', '2026-11-22T17:00:00.000Z', 'PENDING_APPROVAL'),
      agendamento('t', 'CONFIRM', '2026-11-22T18:00:00.000Z', 'CONFIRMED'),
      agendamento('outro', 'ALHEIO', '2026-11-22T19:00:00.000Z', 'PENDING_APPROVAL'),
    )
    const inicios = await agenda.listarInicioDasPendencias('t', new Date('2026-11-22T13:00:00Z'))
    expect(inicios.map((inicio) => inicio.toISOString())).toEqual(['2026-11-22T17:00:00.000Z'])
  })

  it('concluídos do período: ignora outros status e outros dias', async () => {
    const { agenda } = new FakeRepositorios()
    agenda.itens.push(
      agendamento('t', 'FEITO1', '2026-11-22T12:00:00.000Z', 'COMPLETED'),
      agendamento('t', 'CANCEL', '2026-11-22T14:00:00.000Z', 'CANCELLED'),
      agendamento('t', 'FEITO2', '2026-11-25T14:00:00.000Z', 'COMPLETED'),
    )
    expect((await agenda.listarConcluidosNoPeriodo('t', DIA.de, DIA.ate)).map((item) => item.codigo)).toEqual(['FEITO1'])
  })

  it('cliente: conta por status e lista só os que começam a partir da data, do mais recente', async () => {
    const { agenda } = new FakeRepositorios()
    agenda.itens.push(
      agendamento('t', 'A1', '2026-05-10T12:00:00.000Z', 'COMPLETED'),
      agendamento('t', 'A2', '2026-11-10T12:00:00.000Z', 'NO_SHOW'),
      agendamento('t', 'A3', '2026-11-22T12:00:00.000Z', 'CONFIRMED'),
    )
    expect(await agenda.contarDoClientePorStatus('t', 'c1')).toEqual({ COMPLETED: 1, NO_SHOW: 1, CONFIRMED: 1 })
    expect((await agenda.listarDoClienteDesde('t', 'c1', new Date('2026-11-01T00:00:00Z'))).map((item) => item.codigo)).toEqual(['A3', 'A2'])
    expect(await agenda.contarDoClientePorStatus('t', 'outro')).toEqual({})
  })
})
