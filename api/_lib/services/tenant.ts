import { ErroHttp } from '../http/ErroHttp.ts'
import type { BarbeariaDoc } from '../models/documentos.ts'
import type { RepositorioBarbearias } from '../repositories/contratos.ts'

const CABECALHO_TENANT = 'x-tenant-id'
/**
 * Identificador da barbearia: um slug em minúsculas (`casa-do-joao`, `barbearia-central`), de preferência o mesmo nome da pasta em
 * `branding/`. Um UUID também serve. O limite de 63 caracteres e a lista fechada de caracteres impedem injeção em consultas.
 */
const FORMATO_TENANT = /^[a-z0-9]+(-[a-z0-9]+)*$/
const TAMANHO_MAXIMO_TENANT = 63
const DESCRICAO_TENANT = 'slug em minúsculas, números e hífens, até 63 caracteres (ex.: casa-do-joao)'

export const tenantValido = (valor: string): boolean => valor.length <= TAMANHO_MAXIMO_TENANT && FORMATO_TENANT.test(valor)

/** Host pedido pelo navegador, em minúsculas e sem porta (`Casa.com.br:443` → `casa.com.br`). Sem cabeçalho `Host`, vale o da URL. */
export function lerHostDaRequisicao(requisicao: Request): string {
  const bruto = requisicao.headers.get('host') ?? new URL(requisicao.url).host
  return bruto.trim().toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '')
}

async function resolverPeloCabecalho(requisicao: Request, barbearias: RepositorioBarbearias): Promise<BarbeariaDoc> {
  const recebido = requisicao.headers.get(CABECALHO_TENANT)?.trim() ?? ''
  const tenant = recebido.toLowerCase()
  if (!tenantValido(tenant)) {
    throw new ErroHttp(400, 'TENANT_INVALIDO', `Cabeçalho ${CABECALHO_TENANT} inválido (recebido: ${JSON.stringify(recebido)}). Esperado: ${DESCRICAO_TENANT}.`)
  }
  const barbearia = await barbearias.buscarAtiva(tenant)
  if (barbearia) return barbearia
  throw new ErroHttp(404, 'TENANT_NAO_ENCONTRADO', `Barbearia não encontrada para ${CABECALHO_TENANT} ${JSON.stringify(tenant)}.`)
}

const HOSTS_DE_DESENVOLVIMENTO = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Descobre a barbearia de uma requisição pública pelo host (`barbearias.dominios`). Só no desenvolvimento local (`localhost`), onde
 * o host não diz nada, vale o cabeçalho `x-tenant-id`, validado contra as barbearias ativas. Em qualquer outro host, o cabeçalho é
 * ignorado: quem decide é o domínio, nunca o que o navegador manda. Host desconhecido é 404.
 */
export async function resolverBarbeariaPublica(requisicao: Request, barbearias: RepositorioBarbearias): Promise<BarbeariaDoc> {
  const host = lerHostDaRequisicao(requisicao)
  const peloHost = await barbearias.buscarAtivaPorDominio(host)
  if (peloHost) return peloHost
  if (HOSTS_DE_DESENVOLVIMENTO.has(host)) return resolverPeloCabecalho(requisicao, barbearias)
  throw new ErroHttp(404, 'TENANT_NAO_ENCONTRADO', `Nenhuma barbearia cadastrada para o host ${JSON.stringify(host)}. Esperado: um host listado em dominios (tenant:dominio).`)
}

/** Só o identificador do tenant de `resolverBarbeariaPublica`. */
export async function resolverTenantPublico(requisicao: Request, barbearias: RepositorioBarbearias): Promise<string> {
  return (await resolverBarbeariaPublica(requisicao, barbearias)).tenant
}
