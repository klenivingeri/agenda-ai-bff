import { describe, expect, it } from 'vitest'
import type { AtendimentosDoDiaDto, AtendimentosDoMesDto, ServicoRankeadoDto } from '../../shared/contracts.ts'
import { corDaPosicao, fatiasDaPizza, gradienteDaPizza, resumoDoPeriodo } from './estatisticasDeServicos.ts'

const servico = (nome: string, quantidade: number): ServicoRankeadoDto => ({ servicoId: nome, nome, quantidade, receita: 0, percentual: 0 })

describe('fatiasDaPizza', () => {
  it('uma fatia por serviço, em sequência, fechando em 100%', () => {
    const fatias = fatiasDaPizza([servico('Corte', 3), servico('Barba', 1)])
    expect(fatias.map((f) => [f.nome, f.percentual, f.de, f.ate])).toEqual([['Corte', 75, 0, 75], ['Barba', 25, 75, 100]])
  })

  it('agrupa o que passa do limite em "Outros"', () => {
    const fatias = fatiasDaPizza([servico('A', 4), servico('B', 3), servico('C', 2), servico('D', 1)], 2)
    expect(fatias.map((f) => [f.nome, f.quantidade])).toEqual([['A', 4], ['B', 3], ['Outros', 3]])
    expect(fatias.at(-1)?.ate).toBeCloseTo(100)
  })

  it('sem atendimentos não há fatias', () => {
    expect(fatiasDaPizza([])).toEqual([])
  })
})

describe('gradienteDaPizza', () => {
  it('monta o conic-gradient com as cores e faixas das fatias', () => {
    const gradiente = gradienteDaPizza(fatiasDaPizza([servico('Corte', 1), servico('Barba', 1)]))
    expect(gradiente).toBe('conic-gradient(#2563eb 0% 50%, #16a34a 50% 100%)')
  })

  it('sem fatias devolve um círculo cinza', () => {
    expect(gradienteDaPizza([])).toBe('conic-gradient(#9ca3af 0% 100%)')
  })
})

describe('corDaPosicao', () => {
  it('é a mesma cor da fatia do serviço, e cinza depois dos cinco primeiros', () => {
    const ranking = ['A', 'B', 'C', 'D', 'E', 'F'].map((nome) => servico(nome, 1))
    const fatias = fatiasDaPizza(ranking, 6)
    expect(ranking.map((_, indice) => corDaPosicao(indice))).toEqual(fatias.map((fatia) => fatia.cor))
    expect(corDaPosicao(5)).toBe('#9ca3af')
  })
})

describe('resumoDoPeriodo', () => {
  const nomes = [{ servicoId: 'c', nome: 'Corte' }, { servicoId: 'b', nome: 'Barba' }]
  const linha = (dia: string, servicoId: string, quantidade: number, receita: number): AtendimentosDoDiaDto => ({ dia, servicoId, quantidade, receita })
  const dias = [linha('2026-11-15', 'c', 1, 40), linha('2026-11-16', 'c', 2, 80), linha('2026-11-16', 'b', 1, 25), linha('2026-10-01', 'b', 5, 125)]

  it('soma só os dias do intervalo (inclusive as pontas) e ordena pelo mais pedido', () => {
    const resumo = resumoDoPeriodo(dias, [], nomes, '2026-11-15', '2026-11-21')
    expect([resumo.total, resumo.receita]).toEqual([4, 145])
    expect(resumo.ranking.map((item) => [item.nome, item.quantidade, item.receita])).toEqual([['Corte', 3, 120], ['Barba', 1, 25]])
    expect(resumo.ranking[0]?.percentual).toBe(75)
  })

  it('o mesmo serviço muda de posição conforme o período', () => {
    expect(resumoDoPeriodo(dias, [], nomes, '2026-01-01', '2026-12-31').ranking[0]?.nome).toBe('Barba')
    expect(resumoDoPeriodo(dias, [], nomes, '2026-11-01', '2026-11-30').ranking[0]?.nome).toBe('Corte')
  })

  it('período sem atendimento dá total 0 e ranking vazio', () => {
    expect(resumoDoPeriodo(dias, [], nomes, '2026-11-22', '2026-11-28')).toEqual({ total: 0, receita: 0, ranking: [] })
  })

  it('soma os meses fechados que cabem inteiros no período, e não os que só encostam nele', () => {
    const mes = (mesDoResumo: string, servicoId: string, quantidade: number, receita: number): AtendimentosDoMesDto => ({ mes: mesDoResumo, servicoId, quantidade, receita })
    const meses = [mes('2025-02', 'c', 10, 400), mes('2025-03', 'b', 4, 100)]
    expect(resumoDoPeriodo([], meses, nomes, '2025-02-01', '2025-02-28').ranking.map((item) => [item.nome, item.quantidade])).toEqual([['Corte', 10]])
    expect(resumoDoPeriodo([], meses, nomes, '2025-01-01', '2025-12-31').total).toBe(14)
    expect(resumoDoPeriodo([], meses, nomes, '2025-02-15', '2025-03-15').total).toBe(0)
    expect(resumoDoPeriodo([], meses, nomes, '2024-02-01', '2024-02-29').total).toBe(0)
  })
})
