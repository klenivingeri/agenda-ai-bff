import { describe, expect, it } from 'vitest'
import type { HorarioSemanalDto } from '../../../../shared/contracts.ts'
import { ALTURA_DA_HORA, almocoDoDia, distribuirEmColunas, faixaDaGrade, fimDoExpedienteNaGrade, horaDoClique, horaForaDoExpedienteDaPessoa, minutosNoDia } from './gradeDaAgenda.ts'

const FUSO = 'America/Sao_Paulo'

describe('horaDoClique', () => {
  it('converte a altura do clique em horário de meia em meia hora, a partir do início da grade', () => {
    expect(horaDoClique(0, 8 * 60)).toBe('08:00')
    expect(horaDoClique(ALTURA_DA_HORA * 1.6, 8 * 60)).toBe('09:30')
  })
})

describe('minutosNoDia', () => {
  it('lê o horário no fuso da barbearia', () => {
    expect(minutosNoDia('2026-11-23T13:30:00.000Z', FUSO, '2026-11-23')).toBe(10 * 60 + 30)
  })

  it('limita ao dia: antes vale 0 e depois vale 24h', () => {
    expect(minutosNoDia('2026-11-22T15:00:00.000Z', FUSO, '2026-11-23')).toBe(0)
    expect(minutosNoDia('2026-11-24T15:00:00.000Z', FUSO, '2026-11-23')).toBe(24 * 60)
  })
})

describe('distribuirEmColunas', () => {
  it('quem não se sobrepõe fica sozinho na largura', () => {
    const [a, b] = distribuirEmColunas([{ inicio: 540, fim: 600 }, { inicio: 600, fim: 660 }])
    expect([a?.colunas, b?.colunas, b?.coluna]).toEqual([1, 1, 0])
  })

  it('quem se sobrepõe divide em colunas e reaproveita a coluna livre', () => {
    const r = distribuirEmColunas([{ inicio: 540, fim: 660 }, { inicio: 570, fim: 600 }, { inicio: 610, fim: 640 }])
    expect(r.map((item) => item.coluna)).toEqual([0, 1, 1])
    expect(r.map((item) => item.colunas)).toEqual([2, 2, 2])
  })
})

describe('distribuirEmColunas com itens à esquerda', () => {
  it('o marcado fica na primeira coluna mesmo começando depois dos outros', () => {
    const itens = [{ inicio: 540, fim: 600, nome: 'a' }, { inicio: 550, fim: 610, nome: 'b' }, { inicio: 560, fim: 620, nome: 'cancelado' }]
    const r = distribuirEmColunas(itens, (item) => item.nome === 'cancelado')
    expect(r.map((item) => [item.nome, item.coluna])).toEqual([['a', 1], ['b', 2], ['cancelado', 0]])
    expect(r.every((item) => item.colunas === 3)).toBe(true)
  })

  it('marcados que se sobrepõem entre si ocupam as primeiras colunas, e os outros reaproveitam as seguintes', () => {
    const itens = [{ inicio: 540, fim: 660, c: true }, { inicio: 545, fim: 600, c: true }, { inicio: 550, fim: 570, c: false }, { inicio: 580, fim: 640, c: false }]
    const r = distribuirEmColunas(itens, (item) => item.c)
    expect(r.map((item) => item.coluna)).toEqual([0, 1, 2, 2])
  })

  it('só desloca dentro do grupo: quem não se sobrepõe a ninguém continua na largura toda', () => {
    const r = distribuirEmColunas([{ inicio: 540, fim: 600, c: true }, { inicio: 600, fim: 660, c: false }], (item) => item.c)
    expect(r.map((item) => [item.coluna, item.colunas])).toEqual([[0, 1], [0, 1]])
  })
})

describe('faixaDaGrade', () => {
  it('mantém o expediente comum quando tudo cabe nele', () => {
    expect(faixaDaGrade([{ inicio: 600, fim: 660 }])).toEqual({ inicio: 480, fim: 1080 })
  })

  it('estica para horas cheias quando algo sai do expediente', () => {
    expect(faixaDaGrade([{ inicio: 390, fim: 1230 }])).toEqual({ inicio: 360, fim: 1260 })
  })
})

describe('almocoDoDia', () => {
  // 2026-12-02 é quarta-feira (diaSemana 3).
  const quarta = (almoco: { inicio: string; fim: string } | null) => [{ diaSemana: 3, expediente: { inicio: '09:00', fim: '18:00' }, almoco }]

  it('devolve o almoço do dia em minutos', () => {
    expect(almocoDoDia(quarta({ inicio: '12:00', fim: '13:00' }), '2026-12-02')).toEqual({ inicio: 720, fim: 780 })
  })

  it('sem almoço ou sem horário no dia, nenhum', () => {
    expect(almocoDoDia(quarta(null), '2026-12-02')).toBeNull()
    expect(almocoDoDia([], '2026-12-02')).toBeNull()
  })
})

describe('horaForaDoExpedienteDaPessoa', () => {
  // 2026-12-02 é quarta (diaSemana 3); ela trabalha das 09:00 às 18:00.
  const quarta = [{ diaSemana: 3, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }]
  const fora = (minutos: number, horarios: readonly HorarioSemanalDto[] = quarta) => horaForaDoExpedienteDaPessoa(horarios, '2026-12-02', minutos)

  it('hora dentro do expediente da pessoa não fica fraca', () => {
    expect(fora(9 * 60)).toBe(false)
    expect(fora(17 * 60)).toBe(false)
  })

  it('hora antes do início ou a partir do fim fica fraca', () => {
    expect(fora(8 * 60)).toBe(true)
    expect(fora(18 * 60)).toBe(true)
  })

  it('dia sem horário ou folga: todas fracas; sem horário semanal nenhum: nenhuma', () => {
    expect(fora(10 * 60, [{ diaSemana: 3, expediente: null, almoco: null }])).toBe(true)
    expect(fora(10 * 60, [{ diaSemana: 1, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }])).toBe(true)
    expect(fora(10 * 60, [])).toBe(false)
  })
})

describe('fimDoExpedienteNaGrade', () => {
  const quarta: HorarioSemanalDto[] = [{ diaSemana: 3, expediente: { inicio: '09:00', fim: '19:00' }, almoco: null }]

  it('usa o fim do expediente da pessoa; sem horário semanal, o fim da barbearia; na folga, nenhum', () => {
    expect(fimDoExpedienteNaGrade(quarta, '2026-12-02', 21 * 60)).toBe(19 * 60)
    expect(fimDoExpedienteNaGrade([], '2026-12-02', 21 * 60)).toBe(21 * 60)
    expect(fimDoExpedienteNaGrade([{ diaSemana: 3, expediente: null, almoco: null }], '2026-12-02', 21 * 60)).toBeNull()
  })
})
