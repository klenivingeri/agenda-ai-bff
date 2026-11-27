import { describe, expect, it } from 'vitest'
import type { CategoriaDto, ServicoDto } from '../../../shared/contracts.ts'
import { calcularPedido, indexarServicos, itemCompleto, motivoDeBloqueio, valorDoItem, valorMinimoDoServico } from './calculo.ts'
import type { PessoaDoPedido } from './tipos.ts'

const cabelo: ServicoDto = { id: 'cabelo', categoriaId: 'c1', subcategoria: null, nome: 'Cabelo', descricao: '', preco: 40, duracaoBaseMin: 30, ordem: 1, perguntas: [] }
const barba: ServicoDto = { ...cabelo, id: 'barba', nome: 'Barba', preco: 25, duracaoBaseMin: 15 }
const luzes: ServicoDto = {
  ...cabelo,
  id: 'luzes',
  nome: 'Luzes',
  preco: 100,
  duracaoBaseMin: 0,
  perguntas: [
    {
      id: 'tamanho',
      enunciado: 'Tamanho do cabelo',
      opcoes: [
        { rotulo: 'Curto', ajusteDuracaoMin: 60, ajustePreco: 0 },
        { rotulo: 'Médio', ajusteDuracaoMin: 90, ajustePreco: 20 },
        { rotulo: 'Grande', ajusteDuracaoMin: 120, ajustePreco: 40 },
      ],
    },
  ],
}
const categorias: CategoriaDto[] = [{ id: 'c1', nome: 'Cabelo', ordem: 1, subcategorias: [], servicos: [cabelo, barba, luzes] }]
const servicos = indexarServicos(categorias)

const pessoa = (id: string, itens: PessoaDoPedido['itens']): PessoaDoPedido => ({ id, nome: id, itens })

describe('valorDoItem', () => {
  it('serviço sem pergunta é a base', () => {
    expect(valorDoItem(cabelo, {})).toEqual({ duracaoMin: 30, preco: 40 })
  })

  it('a opção escolhida soma duração e preço (Luzes médio = 90 min)', () => {
    expect(valorDoItem(luzes, { tamanho: 1 })).toEqual({ duracaoMin: 90, preco: 120 })
  })

  it('pergunta sem resposta, ou com posição que não existe, não altera nada', () => {
    expect(valorDoItem(luzes, {})).toEqual({ duracaoMin: 0, preco: 100 })
    expect(valorDoItem(luzes, { tamanho: 9 })).toEqual({ duracaoMin: 0, preco: 100 })
  })

  it('não deixa sobra de ponto flutuante no preço', () => {
    const centavos: ServicoDto = { ...cabelo, preco: 0.1, perguntas: [{ id: 'q', enunciado: 'q', opcoes: [{ rotulo: 'a', ajusteDuracaoMin: 0, ajustePreco: 0.2 }, { rotulo: 'b', ajusteDuracaoMin: 0, ajustePreco: 0 }] }] }
    expect(valorDoItem(centavos, { q: 0 }).preco).toBe(0.3)
  })
})

describe('itemCompleto e valorMinimoDoServico', () => {
  it('só está completo quando toda pergunta tem opção válida', () => {
    expect(itemCompleto(cabelo, {})).toBe(true)
    expect(itemCompleto(luzes, {})).toBe(false)
    expect(itemCompleto(luzes, { tamanho: 7 })).toBe(false)
    expect(itemCompleto(luzes, { tamanho: 0 })).toBe(true)
  })

  it('o mínimo usa a menor opção de cada pergunta', () => {
    expect(valorMinimoDoServico(luzes)).toEqual({ duracaoMin: 60, preco: 100 })
    expect(valorMinimoDoServico(cabelo)).toEqual({ duracaoMin: 30, preco: 40 })
  })
})

describe('calcularPedido', () => {
  it('soma as pessoas: Cabelo 30 + Barba 15 + Luzes grande 120', () => {
    const pessoas = [pessoa('eu', [{ servicoId: 'cabelo', respostas: {} }, { servicoId: 'barba', respostas: {} }]), pessoa('filho', [{ servicoId: 'luzes', respostas: { tamanho: 2 } }])]
    expect(calcularPedido(pessoas, servicos)).toEqual({ duracaoMin: 165, preco: 205, quantidade: 3 })
  })

  it('ignora serviço que saiu do catálogo', () => {
    const pessoas = [pessoa('eu', [{ servicoId: 'sumiu', respostas: {} }, { servicoId: 'barba', respostas: {} }])]
    expect(calcularPedido(pessoas, servicos)).toEqual({ duracaoMin: 15, preco: 25, quantidade: 1 })
  })
})

describe('motivoDeBloqueio', () => {
  it('pede um serviço quando não há nenhum', () => {
    expect(motivoDeBloqueio({ duracaoMin: 0, preco: 0, quantidade: 0 })).toContain('ao menos um serviço')
  })

  it('bloqueia acima de 12 h e mostra a duração recebida', () => {
    expect(motivoDeBloqueio({ duracaoMin: 721, preco: 1, quantidade: 1 })).toContain('12 h 1 min')
  })

  it('libera quando está dentro dos limites', () => {
    expect(motivoDeBloqueio({ duracaoMin: 720, preco: 1, quantidade: 1 })).toBeNull()
  })
})
