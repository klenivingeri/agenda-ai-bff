import { describe, expect, it } from 'vitest'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { agruparPorDia, aplicarAcaoNaAgenda, contarDoDia, dataNoFuso, filtrarCancelados, filtrarPorBarbeiro, moverData, periodoDaVisao } from './periodoDaAgenda.ts'

function agendamento(codigo: string, inicio: string, barbeiroId: string | null = 'b1', barbeiroNome = 'João'): AgendamentoPainelDto {
  const bloco = { pessoa: 'Eu', barbeiroId, barbeiroNome, inicio, fim: inicio, servicos: [] }
  return { codigo, status: 'CONFIRMED', inicio, fim: inicio, duracaoMin: 30, preco: 0, criadoEm: inicio, blocos: [bloco], bloqueio: false, cliente: { nome: 'C', telefone: '5511999998888', verificado: false }, acoes: [] }
}

describe('periodoDaVisao', () => {
  it('Dia é o dia escolhido; Mês é o mês inteiro do dia escolhido', () => {
    expect(periodoDaVisao('dia', '2026-11-25')).toEqual({ data: '2026-11-25', dias: 1 })
    expect(periodoDaVisao('mes', '2026-11-25')).toEqual({ data: '2026-11-01', dias: 30 })
    expect(periodoDaVisao('mes', '2026-12-05')).toEqual({ data: '2026-12-01', dias: 31 })
    expect(periodoDaVisao('mes', '2028-02-10')).toEqual({ data: '2028-02-01', dias: 29 })
  })

  it('Semana começa no dia escolhido (hoje) e vai 6 dias à frente', () => {
    expect(periodoDaVisao('semana', '2026-11-25')).toEqual({ data: '2026-11-25', dias: 7 })
  })
})

describe('moverData', () => {
  it('anda um dia, uma semana ou um mês (virando o ano e caindo no dia 1)', () => {
    expect(moverData('dia', '2026-11-30', 1)).toBe('2026-12-01')
    expect(moverData('semana', '2026-11-25', -1)).toBe('2026-11-18')
    expect(moverData('mes', '2026-12-17', 1)).toBe('2027-01-01')
    expect(moverData('mes', '2026-01-17', -1)).toBe('2025-12-01')
  })
})

describe('datas', () => {
  it('lê o dia no fuso da barbearia, não no do aparelho', () => {
    expect(dataNoFuso('2026-11-23T01:00:00Z', 'America/Sao_Paulo')).toBe('2026-11-22')
  })
})

describe('agruparPorDia', () => {
  it('agrupa por dia local em ordem cronológica, e por horário dentro do dia', () => {
    const grupos = agruparPorDia([agendamento('C', '2026-11-23T15:00:00Z'), agendamento('A', '2026-11-22T15:00:00Z'), agendamento('B', '2026-11-22T12:00:00Z')], 'America/Sao_Paulo')
    expect(grupos.map(([dia, itens]) => [dia, itens.map((item) => item.codigo)])).toEqual([['2026-11-22', ['B', 'A']], ['2026-11-23', ['C']]])
  })
})

describe('filtro por barbeiro', () => {
  const lista = [agendamento('A', '2026-11-22T12:00:00Z', 'b1', 'João'), agendamento('B', '2026-11-22T13:00:00Z', 'b2', 'Ana'), agendamento('C', '2026-11-22T14:00:00Z', null)]

  it('filtra por um barbeiro ou mostra todos', () => {
    expect(filtrarPorBarbeiro(lista, 'b2').map((item) => item.codigo)).toEqual(['B'])
    expect(filtrarPorBarbeiro(lista, null)).toHaveLength(3)
  })
})

describe('filtrarCancelados', () => {
  const lista = [
    { ...agendamento('A', '2026-11-20T12:00:00Z'), status: 'CONFIRMED' as const },
    { ...agendamento('B', '2026-11-20T13:00:00Z'), status: 'CANCELLED' as const },
    { ...agendamento('C', '2026-11-20T14:00:00Z'), status: 'PENDING_APPROVAL' as const },
  ]

  it('esconde só os cancelados quando pedido', () => {
    expect(filtrarCancelados(lista, true).map((item) => item.codigo)).toEqual(['A', 'C'])
  })

  it('sem pedir, mostra todos', () => {
    expect(filtrarCancelados(lista, false).map((item) => item.codigo)).toEqual(['A', 'B', 'C'])
  })
})

describe('contarDoDia', () => {
  it('conta só os do dia pedido, no fuso da barbearia', () => {
    const lista = [agendamento('A', '2026-11-20T12:00:00Z'), agendamento('B', '2026-11-21T02:30:00Z'), agendamento('C', '2026-11-21T15:00:00Z')]
    expect(contarDoDia(lista, '2026-11-20', 'America/Sao_Paulo')).toBe(2)
    expect(contarDoDia(lista, '2026-11-21', 'America/Sao_Paulo')).toBe(1)
    expect(contarDoDia(lista, '2026-11-22', 'America/Sao_Paulo')).toBe(0)
  })
})

describe('aplicarAcaoNaAgenda', () => {
  const agenda = { hoje: '2026-11-22', fusoHorario: 'America/Sao_Paulo', diasParaAgendar: 7, barbeiros: [], agendamentos: [agendamento('AAA111', '2026-11-22T12:00:00Z'), agendamento('BBB222', '2026-11-22T14:00:00Z')], pendentes: 2, diasComPendencia: ['2026-11-22'], meusHorarios: [] }

  it('troca só o agendamento da ação e usa as pendências de agora', () => {
    const aceito = { ...agendamento('AAA111', '2026-11-22T12:00:00Z'), status: 'CANCELLED' as const }
    const nova = aplicarAcaoNaAgenda(agenda, { agendamento: aceito, pendentes: 1, diasComPendencia: ['2026-11-22'] })
    expect(nova.agendamentos.map((item) => [item.codigo, item.status])).toEqual([['AAA111', 'CANCELLED'], ['BBB222', 'CONFIRMED']])
    expect(nova).toMatchObject({ pendentes: 1, diasComPendencia: ['2026-11-22'], hoje: '2026-11-22' })
  })

  it('o dia sai das bolinhas quando a última pendência acaba, e a agenda original não muda', () => {
    const nova = aplicarAcaoNaAgenda(agenda, { agendamento: agendamento('BBB222', '2026-11-22T14:00:00Z'), pendentes: 0, diasComPendencia: [] })
    expect(nova.diasComPendencia).toEqual([])
    expect(agenda.diasComPendencia).toEqual(['2026-11-22'])
  })

  it('um código que não está na agenda carregada não entra na lista', () => {
    const nova = aplicarAcaoNaAgenda(agenda, { agendamento: agendamento('ZZZ999', '2026-12-30T12:00:00Z'), pendentes: 2, diasComPendencia: [] })
    expect(nova.agendamentos.map((item) => item.codigo)).toEqual(['AAA111', 'BBB222'])
  })
})
