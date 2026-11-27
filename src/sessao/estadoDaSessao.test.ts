import { describe, expect, it } from 'vitest'
import { ErroDeApi } from '@/services/apiClient.ts'
import { estadoAposFalha } from './estadoDaSessao.ts'

describe('estadoAposFalha', () => {
  it('401 sem sessão vira anônimo', () => {
    expect(estadoAposFalha(new ErroDeApi(401, 'SESSAO_AUSENTE', 'Faça login.'))).toEqual({ situacao: 'anonimo', motivo: 'nenhum' })
  })

  it('401 de sessão expirada guarda o motivo para a tela de login avisar', () => {
    expect(estadoAposFalha(new ErroDeApi(401, 'SESSAO_EXPIRADA', 'Expirou.'))).toEqual({ situacao: 'anonimo', motivo: 'expirada' })
  })

  it('sem conexão e erro do servidor são erro, não logout', () => {
    expect(estadoAposFalha(new ErroDeApi(0, 'SEM_CONEXAO', 'Sem conexão.'))).toEqual({ situacao: 'erro', mensagem: 'Sem conexão.' })
    expect(estadoAposFalha(new ErroDeApi(500, 'ERRO_INTERNO', 'Falhou.')).situacao).toBe('erro')
  })

  it('falha desconhecida vira erro com mensagem padrão', () => {
    expect(estadoAposFalha('x')).toEqual({ situacao: 'erro', mensagem: 'Falha ao consultar a sessão.' })
  })
})
