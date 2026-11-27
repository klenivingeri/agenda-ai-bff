import { describe, expect, it } from 'vitest'
import type { ServicoAdminDto } from '../../../../shared/contracts.ts'
import { camposDaCategoria, paraCategoriaPedido } from './camposDaCategoria.ts'
import { camposDoServico, novaPergunta, paraServicoPedido, removerDaLista, substituirNaLista } from './camposDoServico.ts'

const servico: ServicoAdminDto = {
  id: 's1',
  categoriaId: 'c1',
  subcategoria: null,
  nome: 'Luzes',
  descricao: 'Mechas',
  preco: 150.5,
  duracaoBaseMin: 60,
  ordem: 0,
  ativo: true,
  perguntas: [{ id: 'p1', enunciado: 'Tamanho', opcoes: [{ rotulo: 'Curto', ajusteDuracaoMin: 0, ajustePreco: 0 }, { rotulo: 'Longo', ajusteDuracaoMin: 60, ajustePreco: 30 }] }],
}

describe('categoria: formulário', () => {
  it('separa subcategorias por vírgula, aparando e ignorando vazias', () => {
    const pedido = paraCategoriaPedido({ nome: ' Cabelo ', subcategorias: ' Social, ,Degradê ', ativa: true })
    expect(pedido).toEqual({ nome: 'Cabelo', subcategorias: ['Social', 'Degradê'], ativa: true })
  })

  it('exige o nome e preenche o formulário de uma categoria existente', () => {
    expect(() => paraCategoriaPedido({ nome: '  ', subcategorias: '', ativa: true })).toThrow(/nome/)
    const campos = camposDaCategoria({ id: 'c1', nome: 'Barba', ordem: 0, subcategorias: ['A', 'B'], ativa: false })
    expect(campos).toEqual({ nome: 'Barba', subcategorias: 'A, B', ativa: false })
  })
})

describe('serviço: formulário', () => {
  it('ida e volta mantém os valores e o id das perguntas', () => {
    const pedido = paraServicoPedido(camposDoServico(servico, 'outra'))
    expect(pedido).toMatchObject({ categoriaId: 'c1', subcategoria: null, nome: 'Luzes', preco: 150.5, duracaoBaseMin: 60 })
    expect(pedido.perguntas[0]).toMatchObject({ id: 'p1', opcoes: [{ ajusteDuracaoMin: 0 }, { ajusteDuracaoMin: 60, ajustePreco: 30 }] })
  })

  it('serviço novo começa na categoria dada, ativo, sem perguntas', () => {
    expect(camposDoServico(null, 'c9')).toMatchObject({ categoriaId: 'c9', ativo: true, perguntas: [], duracaoBaseMin: '30' })
  })

  it('aponta a pergunta e a opção com problema, e o campo numérico inválido', () => {
    const base = camposDoServico(null, 'c1')
    const preenchido = { ...base, nome: 'Corte', preco: '40' }
    expect(() => paraServicoPedido({ ...preenchido, preco: 'x' })).toThrow(/Preço/)
    expect(() => paraServicoPedido({ ...preenchido, perguntas: [novaPergunta()] })).toThrow(/Pergunta 1: informe o enunciado/)
    const semTexto = { ...novaPergunta(), enunciado: 'P' }
    expect(() => paraServicoPedido({ ...preenchido, perguntas: [semTexto] })).toThrow(/Pergunta 1, opção 1/)
  })

  it('ajuste de minutos e de reais é opcional: vazio vale 0, e pode ter só um dos dois', () => {
    const base = { ...camposDoServico(null, 'c1'), nome: 'Corte', preco: '40' }
    const opcoes = [
      { rotulo: 'Só informação', ajusteDuracaoMin: '', ajustePreco: '' },
      { rotulo: 'Só preço', ajusteDuracaoMin: '', ajustePreco: '10' },
      { rotulo: 'Só tempo', ajusteDuracaoMin: '15', ajustePreco: ' ' },
    ]
    const pedido = paraServicoPedido({ ...base, perguntas: [{ enunciado: 'P', opcoes }] })
    expect(pedido.perguntas[0]?.opcoes).toEqual([
      { rotulo: 'Só informação', ajusteDuracaoMin: 0, ajustePreco: 0 },
      { rotulo: 'Só preço', ajusteDuracaoMin: 0, ajustePreco: 10 },
      { rotulo: 'Só tempo', ajusteDuracaoMin: 15, ajustePreco: 0 },
    ])
  })

  it('exige categoria e nome', () => {
    expect(() => paraServicoPedido(camposDoServico(null, ''))).toThrow(/categoria/)
    expect(() => paraServicoPedido(camposDoServico(null, 'c1'))).toThrow(/nome/)
  })

  it('substitui e remove sem alterar a lista original', () => {
    const lista = ['a', 'b', 'c']
    expect(substituirNaLista(lista, 1, 'x')).toEqual(['a', 'x', 'c'])
    expect(removerDaLista(lista, 0)).toEqual(['b', 'c'])
    expect(lista).toEqual(['a', 'b', 'c'])
  })
})
