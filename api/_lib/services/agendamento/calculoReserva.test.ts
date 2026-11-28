import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { PessoaDoPedidoDto } from '../../../../shared/contracts.ts'
import type { ServicoDoc } from '../../models/documentos.ts'
import { calcularReserva } from './calculoReserva.ts'

function servico(extra: Partial<ServicoDoc> = {}): ServicoDoc {
  return {
    _id: new ObjectId(), tenant: 't', categoriaId: new ObjectId(), subcategoria: null, nome: 'Cabelo', descricao: '', preco: 40, duracaoBaseMin: 30,
    ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [], ...extra,
  }
}

const luzes = servico({
  nome: 'Luzes', preco: 100, duracaoBaseMin: 60,
  perguntas: [{ id: 'tam', enunciado: 'Tamanho', opcoes: [{ rotulo: 'Curto', ajusteDuracaoMin: 0, ajustePreco: 0 }, { rotulo: 'Grande', ajusteDuracaoMin: 60, ajustePreco: 50.5 }] }],
})
const cabelo = servico()
const catalogo = new Map([cabelo, luzes].map((item) => [item._id.toHexString(), item]))
const pessoa = (nome: string, ...itens: { servico: ServicoDoc; respostas?: Record<string, number> }[]): PessoaDoPedidoDto => ({
  nome, itens: itens.map((item) => ({ servicoId: item.servico._id.toHexString(), respostas: item.respostas ?? {} })),
})

describe('calcularReserva', () => {
  it('soma duração e preço por pessoa e no total', () => {
    const reserva = calcularReserva([pessoa('Eu', { servico: cabelo }), pessoa('Filho', { servico: cabelo })], catalogo)
    expect(reserva.pessoas.map((item) => item.duracaoMin)).toEqual([30, 30])
    expect(reserva).toMatchObject({ duracaoMin: 60, preco: 80 })
  })

  it('aplica a resposta ao serviço e guarda o texto dela no snapshot', () => {
    const reserva = calcularReserva([pessoa('Eu', { servico: luzes, respostas: { tam: 1 } })], catalogo)
    expect(reserva).toMatchObject({ duracaoMin: 120, preco: 150.5 })
    expect(reserva.pessoas[0]?.servicos[0]?.respostas).toEqual([{ pergunta: 'Tamanho', opcao: 'Grande' }])
  })

  it('exige resposta válida em toda pergunta, dizendo o recebido', () => {
    expect(() => calcularReserva([pessoa('Eu', { servico: luzes })], catalogo)).toThrow(/Esperado: posição de 0 a 1/)
    expect(() => calcularReserva([pessoa('Eu', { servico: luzes, respostas: { tam: 5 } })], catalogo)).toThrow(/recebido: 5/)
  })

  it('recusa resposta de pergunta que o serviço não tem', () => {
    expect(() => calcularReserva([pessoa('Eu', { servico: cabelo, respostas: { fantasma: 0 } })], catalogo)).toThrow(/"fantasma" não existe/)
  })

  it('recusa serviço fora do catálogo ativo com 409', () => {
    expect(() => calcularReserva([pessoa('Eu', { servico: servico() })], catalogo)).toThrow(/não está disponível/)
  })

  it('recusa duração total acima do limite', () => {
    const muitas = Array.from({ length: 10 }, () => ({ servico: luzes, respostas: { tam: 1 } }))
    expect(() => calcularReserva([pessoa('Eu', ...muitas)], catalogo)).toThrow(/1200 min/)
  })
})
