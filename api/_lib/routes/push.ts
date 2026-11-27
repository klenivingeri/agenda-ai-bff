import { ObjectId } from 'mongodb'
import { ErroHttp } from '../http/ErroHttp.ts'
import { exigirTexto, lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { identificarCliente } from '../services/cliente/identidade.ts'
import { resolverTenantPublico } from '../services/tenant.ts'

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)
const TAMANHO_MAXIMO_DO_ENDERECO = 2048

/** O endereço do push é um URL https do serviço do navegador; recusar o resto evita gravar lixo e usar o servidor para chamar endereços arbitrários. */
function exigirEnderecoHttps(corpo: Record<string, unknown>): string {
  const endereco = exigirTexto(corpo, 'endpoint')
  const valido = endereco.length <= TAMANHO_MAXIMO_DO_ENDERECO && URL.canParse(endereco) && new URL(endereco).protocol === 'https:'
  if (valido) return endereco
  throw new ErroHttp(400, 'CAMPO_INVALIDO', `Campo "endpoint" inválido (recebido: ${typeof corpo.endpoint}, ${endereco.length} caracteres). Esperado: URL https de até ${TAMANHO_MAXIMO_DO_ENDERECO} caracteres.`)
}

function lerChaves(corpo: Record<string, unknown>): { p256dh: string; auth: string } {
  const chaves = corpo.keys
  if (typeof chaves !== 'object' || chaves === null || Array.isArray(chaves)) throw new ErroHttp(400, 'CAMPO_INVALIDO', `Campo "keys" inválido (recebido: ${chaves === undefined ? 'ausente' : typeof chaves}). Esperado: objeto com p256dh e auth.`)
  const objeto = chaves as Record<string, unknown>
  return { p256dh: exigirTexto(objeto, 'p256dh'), auth: exigirTexto(objeto, 'auth') }
}

/** POST /push/inscricoes: o aparelho do cliente aceitou notificações. Reinscrever o mesmo aparelho só atualiza o registro. */
export const inscreverClienteNoPush: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const donoId = identificarCliente(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos())
  const endpoint = exigirEnderecoHttps(corpo)
  const { p256dh, auth } = lerChaves(corpo)
  await repositorios.inscricoesPush.salvar({ _id: new ObjectId(), tenant, tipo: 'CLIENTE', donoId, endpoint, chaveP256dh: p256dh, chaveAuth: auth, criadoEm: new Date() })
  return respostaJson({ ok: true }, 201)
}
