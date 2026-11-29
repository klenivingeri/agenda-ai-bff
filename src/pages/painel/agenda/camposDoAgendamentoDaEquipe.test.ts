import { describe, expect, it } from 'vitest'
import type { AgendamentoPainelDto, CategoriaDto, ServicoDto } from '../../../../shared/contracts.ts'
import { camposDaEdicao, itemDoServico, novaPessoa, paraPedidoDaEquipe, paraPedidoDeEdicao, type CamposDaPessoa, type CamposDoAgendamentoDaEquipe } from './camposDoAgendamentoDaEquipe.ts'

const barbeiros = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]

const pessoa = (extra: Partial<CamposDaPessoa> = {}): CamposDaPessoa => ({
  chave: 0, nome: 'Ana', telefone: '', hora: '22:00', barbeiroId: 'a', itens: [{ servicoId: 's1', respostas: {} }], ...extra,
})

const campos = (...pessoas: CamposDaPessoa[]): CamposDoAgendamentoDaEquipe => ({ data: '2026-12-03', pessoas })

describe('novaPessoa', () => {
  it('a primeira começa às 09:00 com o primeiro barbeiro', () => {
    expect(novaPessoa(0, barbeiros)).toMatchObject({ hora: '09:00', barbeiroId: 'a', itens: [] })
  })

  it('a seguinte repete o horário e passa para o próximo barbeiro, voltando ao primeiro no fim', () => {
    expect(novaPessoa(1, barbeiros, pessoa({ barbeiroId: 'a' }))).toMatchObject({ hora: '22:00', barbeiroId: 'b' })
    expect(novaPessoa(2, barbeiros, pessoa({ barbeiroId: 'c' }))).toMatchObject({ barbeiroId: 'a' })
  })

  it('sem barbeiros, o barbeiro fica em branco para a validação pedir', () => {
    expect(novaPessoa(0, []).barbeiroId).toBe('')
  })
})

describe('itemDoServico', () => {
  it('responde cada pergunta com a primeira opção', () => {
    const servico = { id: 's1', perguntas: [{ id: 'p1', enunciado: 'Tamanho', opcoes: [] }, { id: 'p2', enunciado: 'Cor', opcoes: [] }] } as unknown as ServicoDto
    expect(itemDoServico(servico)).toEqual({ servicoId: 's1', respostas: { p1: 0, p2: 0 } })
  })
})

describe('paraPedidoDaEquipe', () => {
  it('monta uma pessoa por linha, com o telefone só em dígitos e vazio quando em branco', () => {
    const pedido = paraPedidoDaEquipe(campos(pessoa({ nome: ' Ana ', telefone: '(11) 99999-8888' }), pessoa({ nome: 'Bia', barbeiroId: 'b' })))
    expect(pedido.agendamentos).toMatchObject([
      { nome: 'Ana', telefone: '5511999998888', data: '2026-12-03', hora: '22:00', barbeiroId: 'a' },
      { nome: 'Bia', telefone: '', barbeiroId: 'b' },
    ])
  })

  it.each([
    [{ nome: '  ' }, /Pessoa 1: informe o nome/],
    [{ barbeiroId: '' }, /Pessoa 1: escolha o barbeiro/],
    [{ hora: '' }, /Pessoa 1: escolha o horário/],
    [{ itens: [] }, /Pessoa 1: escolha ao menos um serviço/],
    [{ telefone: '123' }, /Pessoa 1: telefone inválido/],
  ])('recusa pessoa com %o', (extra, mensagem) => {
    expect(() => paraPedidoDaEquipe(campos(pessoa(extra)))).toThrow(mensagem)
  })

  it('aponta a posição da pessoa com problema', () => {
    expect(() => paraPedidoDaEquipe(campos(pessoa(), pessoa({ nome: '' })))).toThrow(/Pessoa 2: informe o nome/)
  })

  it('recusa data vazia', () => {
    expect(() => paraPedidoDaEquipe({ data: '', pessoas: [pessoa()] })).toThrow(/Escolha o dia/)
  })
})

describe('camposDaEdicao', () => {
  const servicoComPergunta = { id: 's1', perguntas: [{ id: 'p1', enunciado: 'Tamanho', opcoes: [{ rotulo: 'Curto' }, { rotulo: 'Longo' }] }] } as unknown as ServicoDto
  const categorias = [{ id: 'c1', nome: 'Cabelo', servicos: [servicoComPergunta] }] as unknown as CategoriaDto[]
  const agendamento = {
    blocos: [{
      pessoa: 'Ana', barbeiroId: 'b1', inicio: '2026-12-04T01:00:00.000Z',
      servicos: [
        { servicoId: 's1', nome: 'Corte', respostas: [{ pergunta: 'Tamanho', opcao: 'Longo' }] },
        { servicoId: 'apagado', nome: 'Antigo', respostas: [] },
      ],
    }],
  } as unknown as AgendamentoPainelDto

  it('preenche dia e hora no fuso da barbearia, barbeiro e serviços, voltando a resposta à posição da opção', () => {
    const { data, pessoas } = camposDaEdicao(agendamento, categorias, 'America/Sao_Paulo')
    expect(data).toBe('2026-12-03')
    expect(pessoas).toEqual([{ chave: 0, nome: 'Ana', telefone: '', hora: '22:00', barbeiroId: 'b1', itens: [{ servicoId: 's1', respostas: { p1: 1 } }] }])
  })

  it('o pedido de edição leva só dia, hora, barbeiro e serviços', () => {
    expect(paraPedidoDeEdicao(camposDaEdicao(agendamento, categorias, 'America/Sao_Paulo'))).toEqual({ data: '2026-12-03', hora: '22:00', barbeiroId: 'b1', itens: [{ servicoId: 's1', respostas: { p1: 1 } }] })
  })
})
