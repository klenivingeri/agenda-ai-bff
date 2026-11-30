import type { IncomingMessage } from 'node:http'
import { describe, expect, it } from 'vitest'
import { escolherRegra, ipDoCliente, Limitador } from './limitador.ts'

const regra = { limite: 2, janelaMs: 1000 }

describe('Limitador', () => {
  it('bloqueia depois do limite e reabre quando a janela acaba', () => {
    let agora = 0
    const limitador = new Limitador(() => agora)
    expect(limitador.consumir('geral', 'a', regra).permitido).toBe(true)
    expect(limitador.consumir('geral', 'a', regra).permitido).toBe(true)
    const bloqueado = limitador.consumir('geral', 'a', regra)
    expect(bloqueado.permitido).toBe(false)
    expect(bloqueado.esperarSegundos).toBe(1)
    agora = 1001
    expect(limitador.consumir('geral', 'a', regra).permitido).toBe(true)
  })

  it('separa IPs e baldes', () => {
    const limitador = new Limitador(() => 0)
    limitador.consumir('geral', 'a', regra)
    limitador.consumir('geral', 'a', regra)
    expect(limitador.consumir('geral', 'b', regra).permitido).toBe(true)
    expect(limitador.consumir('login', 'a', regra).permitido).toBe(true)
  })
})

describe('escolherRegra', () => {
  it('login é o mais apertado, escrita vem depois, leitura é a mais folgada', () => {
    const login = escolherRegra('POST', '/api/auth/google').regra.limite
    const escrita = escolherRegra('POST', '/api/agendamentos').regra.limite
    const leitura = escolherRegra('GET', '/api/horarios').regra.limite
    expect(login).toBeLessThan(escrita)
    expect(escrita).toBeLessThan(leitura)
  })
})

describe('ipDoCliente', () => {
  const entrada = (xff: string | undefined, socket = '10.0.0.1') => ({ headers: { 'x-forwarded-for': xff }, socket: { remoteAddress: socket } }) as unknown as IncomingMessage

  it('usa o último item do X-Forwarded-For, que é o que o Caddy acrescentou', () => {
    expect(ipDoCliente(entrada('1.1.1.1, 2.2.2.2'))).toBe('2.2.2.2')
  })

  it('sem o cabeçalho usa o socket', () => {
    expect(ipDoCliente(entrada(undefined))).toBe('10.0.0.1')
  })
})
