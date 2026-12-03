import { lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { cancelarAgendamento } from '../services/agendamento/cancelarAgendamento.ts'
import { consultarAgendamento, listarAgendamentosDoCliente } from '../services/agendamento/consultarAgendamento.ts'
import { criarAgendamento } from '../services/agendamento/criarAgendamento.ts'
import { sortearCodigo } from '../services/agendamento/codigoCurto.ts'
import { lerPedidoDeAgendamento } from '../services/agendamento/validacaoPedido.ts'
import { identificarCliente, lerContaDaRequisicao } from '../services/cliente/identidade.ts'
import { avisarEquipeDoNovoAgendamento } from '../services/push/avisos.ts'
import { resolverBarbeariaPublica, resolverTenantPublico } from '../services/tenant.ts'

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)

/**
 * POST /agendamentos: o cliente agenda sem login, a não ser que o admin exija (`exigeLoginParaAgendar`: 401 `LOGIN_OBRIGATORIO`).
 * Público (tenant do cabeçalho), mas o agendamento só volta a ser lido por quem tem o ID do navegador (`x-cliente-id`) ou a conta.
 */
export const incluirAgendamento: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios, transportarPush }) => {
  const corpo = await lerCorpoJson(requisicao)
  const repositorios = await obterRepositorios()
  const barbearia = await resolverBarbeariaPublica(requisicao, repositorios.barbearias)
  const { tenant } = barbearia
  const clienteId = identificarCliente(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos())
  const pedido = lerPedidoDeAgendamento(corpo)
  const contaLogada = lerContaDaRequisicao(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos()) !== null
  const login = { disponivel: Boolean(barbearia.googleClientId || ambiente.googleClientId), contaLogada }
  const dependencias = { repositorios, chaveDeDados: ambiente.dataEncryptionKey, agora: new Date(), sortearCodigo, login }
  const agendamento = await criarAgendamento(tenant, clienteId, pedido, dependencias)
  // Sem `await`: o BFF é um processo duradouro na VM, e a resposta não deve esperar o serviço de push externo.
  void avisarEquipeDoNovoAgendamento({ tenant, nomeDoCliente: pedido.nome, inicio: agendamento.inicio }, { repositorios, ambiente, transporte: transportarPush }).catch((erro: unknown) => console.error('[push] aviso à equipe falhou:', erro))
  return respostaJson(agendamento, 201)
}

/** GET /agendamentos: os agendamentos do navegador (Meus agendamentos). */
export const listarMeusAgendamentos: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  return respostaJson(await listarAgendamentosDoCliente(tenant, identificarCliente(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos()), repositorios))
}

/** POST /agendamentos/:codigo/cancelar: o cliente cancela o próprio agendamento. */
export const cancelarMeuAgendamento: ExecutorDeRota = async ({ requisicao, ambiente, parametros, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  return respostaJson(await cancelarAgendamento(tenant, identificarCliente(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos()), parametros.codigo ?? '', repositorios))
}

/** GET /agendamentos/:codigo: status do próprio agendamento. Exige o `x-cliente-id` de quem agendou. */
export const consultarStatusDoAgendamento: ExecutorDeRota = async ({ requisicao, ambiente, parametros, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const clienteId = identificarCliente(requisicao, ambiente.sessionSecret, tenant, agoraEmSegundos())
  return respostaJson(await consultarAgendamento(tenant, clienteId, parametros.codigo ?? '', repositorios))
}
