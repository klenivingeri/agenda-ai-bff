import { describe, expect, it } from 'vitest'
import { mesesDoPeriodo } from './frequencia.ts'

const FUSO = 'America/Sao_Paulo'
const item = (inicio: string) => ({ inicio })

describe('mesesDoPeriodo', () => {
  it('traz 6 meses, do mais recente para o mais antigo, mesmo os sem item', () => {
    const meses = mesesDoPeriodo('2026-11-22', [], FUSO)
    expect(meses.map((mes) => mes.chave)).toEqual(['2026-11', '2026-10', '2026-09', '2026-08', '2026-07', '2026-06'])
    expect(meses[0]?.rotulo).toBe('novembro de 2026')
    expect(meses.every((mes) => mes.itens.length === 0)).toBe(true)
  })

  it('coloca cada item no mês dele, mantendo a ordem recebida', () => {
    const itens = [item('2026-11-23T13:00:00Z'), item('2026-11-02T13:00:00Z'), item('2026-09-30T13:00:00Z')]
    const meses = mesesDoPeriodo('2026-11-22', itens, FUSO)
    expect(meses[0]?.itens).toEqual([itens[0], itens[1]])
    expect(meses[1]?.itens).toEqual([])
    expect(meses[2]?.itens).toEqual([itens[2]])
  })

  it('item de um mês futuro ganha o próprio mês, no topo da lista', () => {
    const meses = mesesDoPeriodo('2026-11-22', [item('2026-12-05T13:00:00Z')], FUSO)
    expect(meses.map((mes) => mes.chave)).toEqual(['2026-12', '2026-11', '2026-10', '2026-09', '2026-08', '2026-07', '2026-06'])
    expect(meses[0]?.itens).toHaveLength(1)
  })

  it('usa o mês do fuso da barbearia: 01:30 UTC de 1º de dezembro ainda é novembro em São Paulo', () => {
    const [mesAtual] = mesesDoPeriodo('2026-11-30', [item('2026-12-01T01:30:00Z')], FUSO)
    expect(mesAtual?.chave).toBe('2026-11')
    expect(mesAtual?.itens).toHaveLength(1)
  })

  it('atravessa a virada do ano', () => {
    const meses = mesesDoPeriodo('2026-02-10', [], FUSO)
    expect(meses.map((mes) => mes.chave)).toEqual(['2026-02', '2026-01', '2025-12', '2025-11', '2025-10', '2025-09'])
  })
})
