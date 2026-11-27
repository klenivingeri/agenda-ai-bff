import { describe, expect, it } from 'vitest'
import type { CategoriaDto, ServicoDto } from '../../../shared/contracts.ts'
import { agruparPorSubcategoria, descreverAjuste, descreverQuantidade, descreverRespostas, descreverValor } from './apresentacao.ts'
import { pessoaOuPrimeira, rascunhoVazio } from './edicao.ts'

/** O formatador de moeda usa espaço não separável depois do "R$"; os textos esperados aqui usam espaço comum. */
const normal = (texto: string): string => texto.replace(/\u00a0/g, ' ')

const base: ServicoDto = { id: 's', categoriaId: 'c', subcategoria: null, nome: 'S', descricao: '', preco: 40, duracaoBaseMin: 30, ordem: 1, perguntas: [] }
const luzes: ServicoDto = {
  ...base,
  id: 'luzes',
  preco: 100,
  duracaoBaseMin: 0,
  perguntas: [{ id: 'tam', enunciado: 'Tamanho', opcoes: [{ rotulo: 'Curto', ajusteDuracaoMin: 60, ajustePreco: 0 }, { rotulo: 'Médio', ajusteDuracaoMin: 90, ajustePreco: 20 }] }],
}

describe('agruparPorSubcategoria', () => {
  const categoria: CategoriaDto = {
    id: 'c', nome: 'Cabelo', ordem: 1, subcategorias: ['Química', 'Corte'],
    servicos: [{ ...base, id: 'a', subcategoria: 'Corte' }, { ...base, id: 'b' }, { ...base, id: 'c', subcategoria: 'Química' }, { ...base, id: 'd', subcategoria: 'Corte' }],
  }

  it('sem subcategoria primeiro, depois a ordem cadastrada, e mantém a ordem dos serviços', () => {
    const grupos = agruparPorSubcategoria(categoria)
    expect(grupos.map((g) => g.titulo)).toEqual([null, 'Química', 'Corte'])
    expect(grupos[2]?.servicos.map((s) => s.id)).toEqual(['a', 'd'])
  })

  it('subcategoria sem serviço não aparece', () => {
    expect(agruparPorSubcategoria({ ...categoria, servicos: [{ ...base, id: 'b' }] }).map((g) => g.titulo)).toEqual([null])
  })
})

describe('descreverValor', () => {
  it('serviço simples mostra duração e preço', () => {
    expect(normal(descreverValor(base))).toBe('30 min · R$ 40,00')
  })

  it('com perguntas e sem escolha, mostra "a partir de" o menor valor', () => {
    expect(normal(descreverValor(luzes))).toBe('a partir de 1 h · R$ 100,00')
  })

  it('com a escolha feita, mostra o valor real', () => {
    expect(normal(descreverValor(luzes, { servicoId: 'luzes', respostas: { tam: 1 } }))).toBe('1 h 30 min · R$ 120,00')
  })
})

describe('descreverRespostas e descreverAjuste', () => {
  it('lista pergunta e opção; resposta inválida some', () => {
    expect(descreverRespostas(luzes, { servicoId: 'luzes', respostas: { tam: 1 } })).toEqual(['Tamanho: Médio'])
    expect(descreverRespostas(luzes, { servicoId: 'luzes', respostas: { tam: 5 } })).toEqual([])
  })

  it('mostra o efeito da opção, com sinal', () => {
    expect(normal(descreverAjuste({ rotulo: 'a', ajusteDuracaoMin: 30, ajustePreco: 20 }))).toBe('+30 min · +R$ 20,00')
    expect(descreverAjuste({ rotulo: 'a', ajusteDuracaoMin: -15, ajustePreco: 0 })).toBe('−15 min')
    expect(descreverAjuste({ rotulo: 'a', ajusteDuracaoMin: 0, ajustePreco: 0 })).toBe('')
  })
})

describe('pessoaOuPrimeira', () => {
  it('devolve a pessoa pedida ou, se ela não existe mais, a primeira', () => {
    const rascunho = rascunhoVazio()
    expect(pessoaOuPrimeira(rascunho, 'pessoa-1').id).toBe('pessoa-1')
    expect(pessoaOuPrimeira(rascunho, 'pessoa-9').id).toBe('pessoa-1')
    expect(pessoaOuPrimeira(rascunho, null).id).toBe('pessoa-1')
  })

  it('lança erro com o recebido quando não há pessoas', () => {
    expect(() => pessoaOuPrimeira({ ...rascunhoVazio(), pessoas: [] }, null)).toThrow('Rascunho sem pessoas')
  })
})

describe('descreverQuantidade', () => {
  it('usa o singular só para um', () => {
    expect(descreverQuantidade(1)).toBe('1 serviço')
    expect(descreverQuantidade(0)).toBe('0 serviços')
    expect(descreverQuantidade(3)).toBe('3 serviços')
  })
})
