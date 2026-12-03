import { describe, expect, it } from 'vitest'
import { gravarEsquecendoLeituras, LeiturasDoPainel, leiturasDoPainel } from './leiturasDoPainel.ts'

function relogio() {
  let agora = 1_000
  return { agora: () => agora, passar: (ms: number) => { agora += ms } }
}

describe('LeiturasDoPainel', () => {
  it('a mesma chave vai ao servidor uma vez, mesmo com pedidos ao mesmo tempo', async () => {
    const leituras = new LeiturasDoPainel(relogio().agora)
    let chamadas = 0
    const buscar = async () => { chamadas += 1; return 'equipe' }
    const respostas = await Promise.all([leituras.ler('equipe', buscar), leituras.ler('equipe', buscar), leituras.ler('equipe', buscar)])
    expect(respostas).toEqual(['equipe', 'equipe', 'equipe'])
    expect(chamadas).toBe(1)
  })

  it('chaves diferentes não se misturam', async () => {
    const leituras = new LeiturasDoPainel(relogio().agora)
    expect(await leituras.ler('equipe', async () => 'a')).toBe('a')
    expect(await leituras.ler('configuracao', async () => 'b')).toBe('b')
  })

  it('depois da validade busca de novo', async () => {
    const { agora, passar } = relogio()
    const leituras = new LeiturasDoPainel(agora)
    let chamadas = 0
    const buscar = async () => ++chamadas
    await leituras.ler('k', buscar)
    passar(29_000)
    await leituras.ler('k', buscar)
    expect(chamadas).toBe(1)
    passar(2_000)
    expect(await leituras.ler('k', buscar)).toBe(2)
  })

  it('falha não fica guardada: o próximo pedido tenta de novo', async () => {
    const leituras = new LeiturasDoPainel(relogio().agora)
    await expect(leituras.ler('k', () => Promise.reject(new Error('rede')))).rejects.toThrow('rede')
    expect(await leituras.ler('k', async () => 'ok')).toBe('ok')
  })

  it('esquecer descarta o guardado, e a leitura que estava em andamento não volta a ser guardada', async () => {
    const leituras = new LeiturasDoPainel(relogio().agora)
    await leituras.ler('k', async () => 'velho')
    leituras.esquecer()
    expect(await leituras.ler('k', async () => 'novo')).toBe('novo')
    let terminar: (valor: string) => void = () => undefined
    const emAndamento = leituras.ler('lenta', () => new Promise<string>((resolver) => { terminar = resolver }))
    leituras.esquecer()
    terminar('antiga')
    expect(await emAndamento).toBe('antiga')
    expect(await leituras.ler('lenta', async () => 'atual')).toBe('atual')
  })
})

describe('gravarEsquecendoLeituras', () => {
  it('depois de gravar, a próxima leitura vai ao servidor; falhando também', async () => {
    await leiturasDoPainel.ler('equipe', async () => 'velha')
    await gravarEsquecendoLeituras(async () => 'salvo')
    expect(await leiturasDoPainel.ler('equipe', async () => 'nova')).toBe('nova')
    await expect(gravarEsquecendoLeituras(() => Promise.reject(new Error('400')))).rejects.toThrow('400')
    expect(await leiturasDoPainel.ler('equipe', async () => 'depois-do-erro')).toBe('depois-do-erro')
  })
})
