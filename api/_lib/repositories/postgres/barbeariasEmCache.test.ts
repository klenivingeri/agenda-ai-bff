import { describe, expect, it } from 'vitest'
import type { BarbeariaDoc } from '../../models/documentos.ts'
import { ObjectId } from '../../models/objectId.ts'
import type { RepositorioBarbearias } from '../contratos.ts'
import { BarbeariasEmCache } from './barbeariasEmCache.ts'

function criarCenario() {
  const consultas = { tenant: 0, dominio: 0 }
  let existe = false
  const barbearia: BarbeariaDoc = { _id: new ObjectId(), tenant: 'casa', nome: 'Casa', ativa: true, criadoEm: new Date(0) }
  const interno = {
    buscarAtiva: async () => { consultas.tenant += 1; return existe ? barbearia : null },
    buscarAtivaPorDominio: async () => { consultas.dominio += 1; return existe ? barbearia : null },
    gravarAssinatura: async () => true,
  } as unknown as RepositorioBarbearias
  let agora = 0
  const cache = new BarbeariasEmCache(interno, () => agora)
  return { cache, consultas, aparecer: () => { existe = true }, passar: (ms: number) => { agora += ms } }
}

describe('BarbeariasEmCache', () => {
  it('guarda o acerto e não volta ao banco dentro da validade', async () => {
    const { cache, consultas, aparecer } = criarCenario()
    aparecer()
    await cache.buscarAtivaPorDominio('casa.com')
    await cache.buscarAtivaPorDominio('casa.com')
    expect(consultas.dominio).toBe(1)
  })

  it('não guarda host desconhecido: o domínio recém-criado vale na hora', async () => {
    const { cache, consultas, aparecer } = criarCenario()
    expect(await cache.buscarAtivaPorDominio('novo.com')).toBeNull()
    aparecer()
    expect(await cache.buscarAtivaPorDominio('novo.com')).not.toBeNull()
    expect(consultas.dominio).toBe(2)
  })

  it('busca de novo depois da validade', async () => {
    const { cache, consultas, aparecer, passar } = criarCenario()
    aparecer()
    await cache.buscarAtiva('casa')
    passar(60_001)
    await cache.buscarAtiva('casa')
    expect(consultas.tenant).toBe(2)
  })

  it('uma gravação do BFF limpa o cache', async () => {
    const { cache, consultas, aparecer } = criarCenario()
    aparecer()
    await cache.buscarAtiva('casa')
    await cache.gravarAssinatura('casa', {} as never)
    await cache.buscarAtiva('casa')
    expect(consultas.tenant).toBe(2)
  })
})
