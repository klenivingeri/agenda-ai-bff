import { describe, expect, it } from 'vitest'
import type { SitePublicoDto } from '../../shared/contracts.ts'
import { FakeStorageService } from './fakeStorageService.ts'
import { CHAVE_SITE_EM_CACHE, guardarSiteEmCache, lerSiteEmCache } from './siteService.ts'

const site = (versao: string): SitePublicoDto => ({
  versao,
  nome: 'Casa',
  aparencia: { subtitulo: '', corPrincipal: '#F97316' },
  aviso: { ativo: false, mensagem: '', tipo: 'INFO', inicio: null, fim: null },
  configuracao: { estiloHorarios: 'REDONDO', grade: 15, clienteEscolheBarbeiro: false, exigeLoginParaAgendar: false, whatsappBarbearia: '', enderecoBarbearia: '', fusoHorario: 'America/Sao_Paulo', funcionamento: [] },
  integracoes: { googleClientId: '', vapidPublicKey: '' },
  categorias: [],
  barbeiros: [],
})

describe('cópia do site no navegador', () => {
  it('guarda e devolve a mesma cópia', () => {
    const storage = new FakeStorageService()
    guardarSiteEmCache(storage, site('v1'))
    expect(lerSiteEmCache(storage)).toEqual(site('v1'))
  })

  it('troca a cópia quando a versão muda', () => {
    const storage = new FakeStorageService()
    guardarSiteEmCache(storage, site('v1'))
    guardarSiteEmCache(storage, site('v2'))
    expect(lerSiteEmCache(storage)?.versao).toBe('v2')
  })

  it('não regrava quando a versão é a mesma', () => {
    const storage = new FakeStorageService()
    guardarSiteEmCache(storage, site('v1'))
    storage.gravar(CHAVE_SITE_EM_CACHE, JSON.stringify({ ...site('v1'), nome: 'marcador' }))
    guardarSiteEmCache(storage, site('v1'))
    expect(lerSiteEmCache(storage)?.nome).toBe('marcador')
  })

  it.each([['texto solto'], ['{"versao":1}'], ['null'], ['[]']])('cópia fora do formato (%s) é ignorada', (conteudo) => {
    const storage = new FakeStorageService()
    storage.gravar(CHAVE_SITE_EM_CACHE, conteudo)
    expect(lerSiteEmCache(storage)).toBeNull()
  })
})
