import { describe, expect, it } from 'vitest'
import type { ServicoDto } from '../../../shared/contracts.ts'
import { adicionarPessoa, definirBarbeiro, definirHorario, definirItem, MAXIMO_DE_PESSOAS, rascunhoVazio, removerItem, removerPessoa } from './edicao.ts'
import { reconciliarRascunho } from './rascunho.ts'

const servico = (id: string, perguntas: ServicoDto['perguntas'] = []): ServicoDto => ({
  id, categoriaId: 'c', subcategoria: null, nome: id, descricao: '', preco: 10, duracaoBaseMin: 10, ordem: 1, perguntas,
})
const pergunta = { id: 'q', enunciado: 'q', opcoes: [{ rotulo: 'a', ajusteDuracaoMin: 5, ajustePreco: 0 }] }
const horario = { inicio: '2026-11-22T12:00:00.000Z', hora: '09:00', barbeiroId: null }

describe('edição do rascunho', () => {
  it('começa com uma pessoa, "Eu", sem serviços', () => {
    expect(rascunhoVazio().pessoas).toEqual([{ id: 'pessoa-1', nome: 'Eu', itens: [] }])
  })

  it('definirItem inclui e depois troca as respostas do mesmo serviço', () => {
    const a = definirItem(rascunhoVazio(), 'pessoa-1', { servicoId: 'luzes', respostas: { q: 0 } })
    const b = definirItem(a, 'pessoa-1', { servicoId: 'luzes', respostas: { q: 1 } })
    expect(b.pessoas[0]?.itens).toEqual([{ servicoId: 'luzes', respostas: { q: 1 } }])
  })

  it('mudar serviços ou pessoas apaga o horário tocado; mudar o barbeiro também', () => {
    const comHorario = definirHorario(rascunhoVazio(), horario)
    expect(definirItem(comHorario, 'pessoa-1', { servicoId: 's', respostas: {} }).horario).toBeNull()
    expect(removerItem(comHorario, 'pessoa-1', 's').horario).toBeNull()
    expect(adicionarPessoa(comHorario).horario).toBeNull()
    expect(definirBarbeiro(comHorario, 'b1').horario).toBeNull()
  })

  it('o id da pessoa nova não repete depois de remover alguém', () => {
    let r = adicionarPessoa(adicionarPessoa(rascunhoVazio()))
    r = adicionarPessoa(removerPessoa(r, 'pessoa-2'))
    expect(r.pessoas.map((p) => p.id)).toEqual(['pessoa-1', 'pessoa-3', 'pessoa-4'])
  })

  it('respeita o máximo de pessoas e nunca remove a última', () => {
    let r = rascunhoVazio()
    for (let i = 0; i < MAXIMO_DE_PESSOAS + 2; i++) r = adicionarPessoa(r)
    expect(r.pessoas).toHaveLength(MAXIMO_DE_PESSOAS)
    expect(removerPessoa(rascunhoVazio(), 'pessoa-1').pessoas).toHaveLength(1)
  })
})

describe('reconciliarRascunho', () => {
  const catalogo = new Map([['cabelo', servico('cabelo')], ['luzes', servico('luzes', [pergunta])]])

  it('mantém o que ainda vale, inclusive o horário', () => {
    const base = definirHorario(definirItem(rascunhoVazio(), 'pessoa-1', { servicoId: 'cabelo', respostas: {} }), horario)
    expect(reconciliarRascunho(base, catalogo, [])).toEqual(base)
  })

  it('tira serviço que saiu do ar e apaga o horário', () => {
    const base = definirHorario(definirItem(rascunhoVazio(), 'pessoa-1', { servicoId: 'velho', respostas: {} }), horario)
    const resultado = reconciliarRascunho(base, catalogo, [])
    expect(resultado.pessoas[0]?.itens).toEqual([])
    expect(resultado.horario).toBeNull()
  })

  it('tira serviço cuja pergunta ficou sem resposta válida', () => {
    const base = definirItem(rascunhoVazio(), 'pessoa-1', { servicoId: 'luzes', respostas: { q: 4 } })
    expect(reconciliarRascunho(base, catalogo, []).pessoas[0]?.itens).toEqual([])
  })

  it('barbeiro que não atende mais volta a qualquer', () => {
    const base = definirBarbeiro(rascunhoVazio(), 'b-antigo')
    expect(reconciliarRascunho(base, catalogo, ['b1']).barbeiroId).toBeNull()
    expect(reconciliarRascunho(definirBarbeiro(rascunhoVazio(), 'b1'), catalogo, ['b1']).barbeiroId).toBe('b1')
  })
})
