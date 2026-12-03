import { describe, expect, it } from 'vitest'
import { guardarResultado, MAXIMO_DE_RESPOSTAS_GUARDADAS, soComEste } from './memoriaDeRecursos.ts'
import type { EstadoDoRecurso } from './useRecurso.ts'

const pronto = (dados: string): EstadoDoRecurso<string> => ({ situacao: 'pronto', dados })
const erro: EstadoDoRecurso<string> = { situacao: 'erro', mensagem: 'falhou' }

describe('guardarResultado', () => {
  it('guarda por chave, sem mexer na memória anterior', () => {
    const vazia = new Map<string, EstadoDoRecurso<string>>()
    const nova = guardarResultado(vazia, 'dia', pronto('a'), false)
    expect(nova.get('dia')).toEqual(pronto('a'))
    expect(vazia.size).toBe(0)
  })

  it('passando do limite, sai a mais antiga; reler uma chave a deixa como a mais nova', () => {
    let memoria: ReturnType<typeof guardarResultado<string>> = new Map()
    for (let i = 0; i < MAXIMO_DE_RESPOSTAS_GUARDADAS; i++) memoria = guardarResultado(memoria, `k${i}`, pronto(String(i)), false)
    memoria = guardarResultado(memoria, 'k0', pronto('novo'), false)
    memoria = guardarResultado(memoria, 'extra', pronto('x'), false)
    expect(memoria.size).toBe(MAXIMO_DE_RESPOSTAS_GUARDADAS)
    expect(memoria.has('k1')).toBe(false)
    expect(memoria.get('k0')).toEqual(pronto('novo'))
  })

  it('falha em segundo plano não apaga os dados da tela, mas aparece onde não havia nada', () => {
    const comDados = guardarResultado(new Map(), 'dia', pronto('a'), false)
    expect(guardarResultado(comDados, 'dia', erro, true).get('dia')).toEqual(pronto('a'))
    expect(guardarResultado(new Map(), 'dia', erro, true).get('dia')).toEqual(erro)
  })

  it('a falha de uma busca pedida (não em segundo plano) substitui os dados', () => {
    const comDados = guardarResultado(new Map(), 'dia', pronto('a'), false)
    expect(guardarResultado(comDados, 'dia', erro, false).get('dia')).toEqual(erro)
  })
})

describe('soComEste', () => {
  it('descarta os outros períodos guardados', () => {
    expect([...soComEste('dia', pronto('a')).keys()]).toEqual(['dia'])
  })
})
