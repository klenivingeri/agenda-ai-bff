import { describe, expect, it } from 'vitest'
import { FakeStorageService } from '@/services/fakeStorageService.ts'
import { CHAVE_CONTATO, gravarContato, lerContato, obterIdDoNavegador } from './clienteDoNavegador.ts'

const ID = '11111111-1111-4111-8111-111111111111'

describe('obterIdDoNavegador', () => {
  it('gera na primeira vez e devolve o mesmo nas seguintes', () => {
    const storage = new FakeStorageService()
    expect(obterIdDoNavegador(storage, () => ID)).toBe(ID)
    expect(obterIdDoNavegador(storage, () => 'outro')).toBe(ID)
  })

  it('troca um valor guardado fora do formato', () => {
    const storage = new FakeStorageService()
    storage.gravar('app:cliente:v1', 'lixo')
    expect(obterIdDoNavegador(storage, () => ID)).toBe(ID)
  })
})

describe('contato guardado', () => {
  it('grava e lê nome e telefone; conteúdo ilegível dá nulo', () => {
    const storage = new FakeStorageService()
    expect(lerContato(storage)).toBeNull()
    gravarContato(storage, { nome: 'Carlos', telefone: '5511999998888' })
    expect(lerContato(storage)).toEqual({ nome: 'Carlos', telefone: '5511999998888' })
    storage.gravar(CHAVE_CONTATO, '{quebrado')
    expect(lerContato(storage)).toBeNull()
  })
})
