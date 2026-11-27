import type { SitePublicoDto } from '../../shared/contracts.ts'
import { clienteApi } from './apiClient.ts'
import type { StorageService } from './storageService.ts'

/** Sobe o número quando o formato do `SitePublicoDto` muda, para uma cópia antiga não quebrar a tela. */
export const CHAVE_SITE_EM_CACHE = 'app:site:v2'

/** Aparência, aviso, horários e catálogo ativos em um pedido só. */
export function buscarSitePublico(): Promise<SitePublicoDto> {
  return clienteApi.chamar<SitePublicoDto>('/site')
}

const ehObjeto = (valor: unknown): valor is Record<string, unknown> => typeof valor === 'object' && valor !== null && !Array.isArray(valor)

function pareceSite(valor: unknown): valor is SitePublicoDto {
  if (!ehObjeto(valor)) return false
  const { versao, nome, aparencia, aviso, configuracao, categorias, barbeiros, integracoes } = valor
  return typeof versao === 'string' && typeof nome === 'string' && ehObjeto(aparencia) && ehObjeto(aviso) && ehObjeto(configuracao) && Array.isArray(categorias) && Array.isArray(barbeiros) && ehObjeto(integracoes)
}

/** Última cópia guardada, para a Home abrir na hora enquanto o servidor responde. `null` se não há ou está fora do formato. */
export function lerSiteEmCache(storage: StorageService): SitePublicoDto | null {
  const texto = storage.ler(CHAVE_SITE_EM_CACHE)
  if (texto === null) return null
  try {
    const lido: unknown = JSON.parse(texto)
    return pareceSite(lido) ? lido : null
  } catch {
    return null
  }
}

/** Só regrava quando a versão mudou: é a "versão" que diz se o cliente já tem a cópia certa. */
export function guardarSiteEmCache(storage: StorageService, site: SitePublicoDto): void {
  if (lerSiteEmCache(storage)?.versao === site.versao) return
  storage.gravar(CHAVE_SITE_EM_CACHE, JSON.stringify(site))
}
