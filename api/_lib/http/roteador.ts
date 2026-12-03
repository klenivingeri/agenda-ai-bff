import type { Ambiente } from '../ambiente.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import type { VerificadorGoogle } from '../services/googleVerificador.ts'
import type { ApiDeAssinaturas } from '../services/mercadoPago.ts'
import type { TransportePush } from '../services/push/envio.ts'
import { ErroHttp } from './ErroHttp.ts'
import type { CacheDeLeituras } from './cacheDeLeituras.ts'

/** O que cada rota recebe: a requisição, o caminho sem o prefixo `/api`, parâmetros do caminho (`:id`) e as dependências injetadas. */
export interface ContextoDaRota {
  requisicao: Request
  caminho: string
  parametros: Record<string, string>
  ambiente: Ambiente
  obterRepositorios: () => Promise<Repositorios>
  /** Leituras públicas guardadas na memória, por barbearia. */
  leituras: CacheDeLeituras
  /** Ausente quando `GOOGLE_CLIENT_ID` não está configurado. */
  verificarGoogle?: VerificadorGoogle
  /** Ausente nos testes: sem transporte, nenhum push é enviado. */
  transportarPush?: TransportePush
  /** Ausente quando não há token do Mercado Pago no ambiente (e nos testes que não cobrem a assinatura). */
  mercadoPago?: ApiDeAssinaturas
}

export type ExecutorDeRota = (contexto: ContextoDaRota) => Promise<Response>

/** Tabela de rotas: chave `"METODO /caminho"`. Segmentos `:nome` capturam o valor em `parametros`. */
export type TabelaDeRotas = Record<string, ExecutorDeRota>

interface RotaLocalizada {
  executar: ExecutorDeRota
  parametros: Record<string, string>
}

const PREFIXO_DA_API = '/api'

/** `/api/site/` -> `/site`. Funciona com ou sem o prefixo, para o servidor da VM e para o local. */
export function extrairCaminho(url: string): string {
  const { pathname } = new URL(url)
  const semPrefixo = pathname.startsWith(PREFIXO_DA_API) ? pathname.slice(PREFIXO_DA_API.length) : pathname
  return semPrefixo.replace(/\/+$/, '') || '/'
}

/** Segmento com % malformado não casa (vira 404) em vez de derrubar a requisição com 500. */
function decodificarSegmento(segmento: string): string | null {
  try {
    return decodeURIComponent(segmento)
  } catch {
    return null
  }
}

/** Um segmento do molde contra o do caminho. Segmento `:nome` captura o valor (não vazio) em `parametros`. */
function casarSegmento(segmento: string, valor: string, parametros: Record<string, string>): boolean {
  if (!segmento.startsWith(':')) return segmento === valor
  const decodificado = valor ? decodificarSegmento(valor) : null
  if (decodificado === null) return false
  parametros[segmento.slice(1)] = decodificado
  return true
}

/** Casa o caminho com um molde como `/painel/servicos/:id`. Devolve os parâmetros ou `null` se não casa. */
export function casarMolde(molde: string, caminho: string): Record<string, string> | null {
  const segmentosDoMolde = molde.split('/')
  const segmentosDoCaminho = caminho.split('/')
  if (segmentosDoMolde.length !== segmentosDoCaminho.length) return null
  const parametros: Record<string, string> = {}
  const casou = segmentosDoMolde.every((segmento, indice) => casarSegmento(segmento, segmentosDoCaminho[indice] ?? '', parametros))
  return casou ? parametros : null
}

function procurarPorMolde(tabela: TabelaDeRotas, metodo: string | null, caminho: string): RotaLocalizada | null {
  for (const [chave, executar] of Object.entries(tabela)) {
    const [metodoDaChave = '', molde = ''] = chave.split(' ')
    if (metodo !== null && metodoDaChave !== metodo) continue
    const parametros = casarMolde(molde, caminho)
    if (parametros) return { executar, parametros }
  }
  return null
}

/** Escolhe a rota pelo método e caminho. Caminho desconhecido é 404; caminho conhecido com outro método é 405. */
export function localizarRota(tabela: TabelaDeRotas, metodo: string, caminho: string): RotaLocalizada {
  const exata = tabela[`${metodo} ${caminho}`]
  if (exata) return { executar: exata, parametros: {} }
  const porMolde = procurarPorMolde(tabela, metodo, caminho)
  if (porMolde) return porMolde
  if (procurarPorMolde(tabela, null, caminho)) throw new ErroHttp(405, 'METODO_NAO_PERMITIDO', `Método ${metodo} não permitido em ${caminho}.`)
  throw new ErroHttp(404, 'ROTA_NAO_ENCONTRADA', `Rota ${metodo} ${caminho} não existe.`)
}
