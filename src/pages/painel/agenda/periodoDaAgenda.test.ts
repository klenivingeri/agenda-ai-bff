import { describe, expect, it } from 'vitest'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { agruparPorDia, dataNoFuso, filtrarPorBarbeiro, moverData, periodoDaVisao, somarDiasDaData } from './periodoDaAgenda.ts'

function agendamento(codigo: string, inicio: string, barbeiroId: string | null = 'b1', barbeiroNome = 'João'): AgendamentoPainelDto {
  const bloco = { pessoa: 'Eu', barbeiroId, barbeiroNome, inicio, fim: inicio, servicos: [] }
  return { codigo, status: 'CONFIRMED', inicio, fim: inicio, duracaoMin: 30, preco: 0, contatoConfirmado: true, criadoEm: inicio, blocos: [bloco], cliente: { nome: 'C', telefone: '5511999998888' }, acoes: [] }
}

describe('periodoDaVisao', () => {
  it('Dia é o dia escolhido; Mês é o mês inteiro do dia escolhido', () => {
    expect(periodoDaVisao('dia', '2026-11-25')).toEqual({ data: '2026-11-25', dias: 1 })
    expect(periodoDaVisao('mes', '2026-11-25')).toEqual({ data: '2026-11-01', dias: 30 })
    expect(periodoDaVisao('mes', '2026-12-05')).toEqual({ data: '2026-12-01', dias: 31 })
    expect(periodoDaVisao('mes', '2028-02-10')).toEqual({ data: '2028-02-01', dias: 29 })
  })

  it('Semana começa no domingo da semana do dia escolhido', () => {
    expect(periodoDaVisao('semana', '2026-11-25')).toEqual({ data: '2026-11-22', dias: 7 })
    expect(periodoDaVisao('semana', '2026-11-22')).toEqual({ data: '2026-11-22', dias: 7 })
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
  it('soma dias atravessando o mês e lê o dia no fuso da barbearia, não no do aparelho', () => {
    expect(somarDiasDaData('2026-11-30', 1)).toBe('2026-12-01')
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
