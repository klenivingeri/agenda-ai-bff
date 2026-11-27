import { describe, expect, it } from 'vitest'
import { moverPeriodo, periodoDaFrequencia } from './frequenciaDeServicos.ts'

const HOJE = '2026-11-22' // domingo
const DIAS = [
  { dia: '2026-11-16', quantidade: 2 },
  { dia: '2026-11-22', quantidade: 1 },
  { dia: '2026-10-05', quantidade: 4 },
  { dia: '2025-12-01', quantidade: 3 },
]

describe('periodoDaFrequencia: semana', () => {
  it('vai de domingo a sábado e traz os 7 dias, os vazios com 0', () => {
    const periodo = periodoDaFrequencia(DIAS, [], 'semana', HOJE, HOJE)
    expect([periodo.inicio, periodo.fim, periodo.titulo]).toEqual(['2026-11-22', '2026-11-28', '22/11 – 28/11'])
    expect(periodo.barras.map((b) => b.rotulo)).toEqual(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'])
    expect(periodo.barras.map((b) => b.quantidade)).toEqual([1, 0, 0, 0, 0, 0, 0])
    expect(periodo.barras[0]?.atual).toBe(true)
  })

  it('um dia no meio da semana cai na semana certa (segunda 16/11 pertence à semana de domingo 15/11)', () => {
    const periodo = periodoDaFrequencia(DIAS, [], 'semana', '2026-11-16', HOJE)
    expect([periodo.inicio, periodo.fim]).toEqual(['2026-11-15', '2026-11-21'])
    expect(periodo.barras[1]).toMatchObject({ chave: '2026-11-16', quantidade: 2 })
  })
})

describe('periodoDaFrequencia: mês', () => {
  it('traz o mês inteiro, um dia por barra', () => {
    const periodo = periodoDaFrequencia(DIAS, [], 'mes', HOJE, HOJE)
    expect([periodo.titulo, periodo.inicio, periodo.fim]).toEqual(['novembro de 2026', '2026-11-01', '2026-11-30'])
    expect(periodo.barras).toHaveLength(30)
    expect(periodo.barras[15]).toMatchObject({ rotulo: '16', quantidade: 2 })
    expect(periodo.barras[21]).toMatchObject({ rotulo: '22', quantidade: 1, atual: true })
  })

  it('respeita o tamanho do mês (fevereiro de 2028 tem 29 dias)', () => {
    expect(periodoDaFrequencia([], [], 'mes', '2028-02-10', HOJE).barras).toHaveLength(29)
  })
})

describe('periodoDaFrequencia: ano', () => {
  it('traz os 12 meses de janeiro a dezembro, somando os dias de cada um', () => {
    const periodo = periodoDaFrequencia(DIAS, [], 'ano', HOJE, HOJE)
    expect(periodo.titulo).toBe('2026')
    expect(periodo.barras.map((b) => b.rotulo).join(' ')).toBe('jan fev mar abr mai jun jul ago set out nov dez')
    expect(periodo.barras[9]?.quantidade).toBe(4)
    expect(periodo.barras[10]).toMatchObject({ quantidade: 3, atual: true })
  })
})

describe('periodoDaFrequencia: ano com meses já resumidos', () => {
  it('usa o total do resumo nos meses antigos e os dias nos recentes', () => {
    const periodo = periodoDaFrequencia(DIAS, [{ mes: '2026-02', quantidade: 12 }, { mes: '2026-02', quantidade: 3 }], 'ano', HOJE, HOJE)
    expect(periodo.barras[1]?.quantidade).toBe(15)
    expect(periodo.barras[10]?.quantidade).toBe(3)
  })
})

describe('periodoDaFrequencia: vários serviços no mesmo dia', () => {
  it('soma as linhas do dia', () => {
    const linhas = [{ dia: '2026-11-22', quantidade: 2 }, { dia: '2026-11-22', quantidade: 3 }]
    expect(periodoDaFrequencia(linhas, [], 'semana', HOJE, HOJE).barras[0]?.quantidade).toBe(5)
  })
})

describe('moverPeriodo', () => {
  it('semana anda 7 dias, mês anda um mês (virando o ano) e ano anda um ano', () => {
    expect(moverPeriodo('2026-11-22', 'semana', -1)).toBe('2026-11-15')
    expect(moverPeriodo('2026-01-10', 'mes', -1)).toBe('2025-12-01')
    expect(moverPeriodo('2026-12-10', 'mes', 1)).toBe('2027-01-01')
    expect(moverPeriodo('2026-11-22', 'ano', -1)).toBe('2025-01-01')
  })
})

describe('visão do dia', () => {
  it('o período é o próprio dia, sem barras, e as setas andam um dia (virando o mês)', () => {
    const periodo = periodoDaFrequencia(DIAS, [], 'dia', HOJE, HOJE)
    expect([periodo.inicio, periodo.fim, periodo.barras]).toEqual([HOJE, HOJE, []])
    expect(moverPeriodo('2026-12-01', 'dia', -1)).toBe('2026-11-30')
    expect(moverPeriodo('2026-11-30', 'dia', 1)).toBe('2026-12-01')
  })
})
