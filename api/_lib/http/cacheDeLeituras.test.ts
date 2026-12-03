import { describe, expect, it } from 'vitest'
import { CacheDeLeituras } from './cacheDeLeituras.ts'

function cenario() {
  let agora = 0
  const cache = new CacheDeLeituras(() => agora)
  const chamadas: string[] = []
  const buscar = (valor: string) => async () => { chamadas.push(valor); return valor }
  return { cache, chamadas, buscar, passar: (ms: number) => { agora += ms } }
}

describe('CacheDeLeituras', () => {
  it('guarda a leitura dentro da validade e busca de novo depois dela', async () => {
    const { cache, chamadas, buscar, passar } = cenario()
    await cache.obter('a', 'site', 'k', 1000, buscar('1'))
    await cache.obter('a', 'site', 'k', 1000, buscar('2'))
    expect(chamadas).toEqual(['1'])
    passar(1001)
    expect(await cache.obter('a', 'site', 'k', 1000, buscar('3'))).toBe('3')
  })

  it('pedidos simultâneos esperam a mesma busca: uma só ida ao banco', async () => {
    const { cache } = cenario()
    let idas = 0
    const lenta = async () => { idas += 1; await new Promise((resolver) => setTimeout(resolver, 5)); return 'ok' }
    const respostas = await Promise.all(Array.from({ length: 300 }, () => cache.obter('a', 'site', 'k', 1000, lenta)))
    expect(idas).toBe(1)
    expect(new Set(respostas)).toEqual(new Set(['ok']))
  })

  it('erro não é guardado: o pedido seguinte tenta de novo', async () => {
    const { cache, buscar } = cenario()
    await expect(cache.obter('a', 'site', 'k', 1000, async () => { throw new Error('banco fora') })).rejects.toThrow('banco fora')
    expect(await cache.obter('a', 'site', 'k', 1000, buscar('depois'))).toBe('depois')
  })

  it('uma barbearia não enxerga nem limpa o cache da outra', async () => {
    const { cache, chamadas, buscar } = cenario()
    await cache.obter('a', 'site', 'k', 1000, buscar('a1'))
    await cache.obter('b', 'site', 'k', 1000, buscar('b1'))
    cache.invalidar('a')
    await cache.obter('b', 'site', 'k', 1000, buscar('b2'))
    await cache.obter('a', 'site', 'k', 1000, buscar('a2'))
    expect(chamadas).toEqual(['a1', 'b1', 'a2'])
  })

  it('invalida só o grupo pedido, ou todos sem grupo', async () => {
    const { cache, chamadas, buscar } = cenario()
    await cache.obter('a', 'site', 'site', 1000, buscar('s1'))
    await cache.obter('a', 'agenda', 'h', 1000, buscar('h1'))
    cache.invalidar('a', 'agenda')
    await cache.obter('a', 'site', 'site', 1000, buscar('s2'))
    await cache.obter('a', 'agenda', 'h', 1000, buscar('h2'))
    cache.invalidar('a')
    await cache.obter('a', 'site', 'site', 1000, buscar('s3'))
    expect(chamadas).toEqual(['s1', 'h1', 'h2', 's3'])
  })

  it('leitura que começou antes da invalidação não fica guardada com o dado velho', async () => {
    const { cache, buscar } = cenario()
    let liberar: () => void = () => undefined
    const velha = cache.obter('a', 'site', 'k', 1000, () => new Promise<string>((resolver) => { liberar = () => resolver('velho') }))
    cache.invalidar('a')
    liberar()
    expect(await velha).toBe('velho')
    expect(await cache.obter('a', 'site', 'k', 1000, buscar('novo'))).toBe('novo')
  })

  it('não passa de 200 leituras por barbearia (chave vinda do navegador não enche a memória)', async () => {
    const { cache, chamadas, buscar } = cenario()
    for (let i = 0; i < 250; i++) await cache.obter('a', 'agenda', `h${i}`, 1000, buscar(`v${i}`))
    await cache.obter('a', 'agenda', 'h0', 1000, buscar('de-novo'))
    expect(chamadas.at(-1)).toBe('de-novo')
    await cache.obter('a', 'agenda', 'h249', 1000, buscar('nao-chama'))
    expect(chamadas).not.toContain('nao-chama')
  })
})
