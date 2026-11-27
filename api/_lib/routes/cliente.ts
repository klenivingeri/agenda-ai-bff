import { cookieDeCliente, cookieDeClienteEncerrado, requisicaoEhSegura } from '../http/cookies.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { exigirTexto, lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { lerIdDoNavegador } from '../services/agendamento/validacaoPedido.ts'
import { montarPerfil, vincularNavegadorAConta } from '../services/cliente/contaDoCliente.ts'
import { identificarCliente, lerContaDaRequisicao } from '../services/cliente/identidade.ts'
import { DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS, criarTokenDoCliente } from '../services/sessaoCliente.ts'
import { resolverBarbeariaPublica, resolverTenantPublico } from '../services/tenant.ts'

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)

/** O navegador pode não ter ID ainda (primeiro acesso direto pela tela de entrar); nesse caso não há o que migrar. */
function lerIdDoNavegadorSeHouver(requisicao: Request): string | null {
  try {
    return lerIdDoNavegador(requisicao)
  } catch {
    return null
  }
}

/** POST /cliente/entrar: troca a credencial do Google por um cookie de conta e traz o cadastro do navegador junto. */
export const entrarComGoogle: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios, verificarGoogle }) => {
  const corpo = await lerCorpoJson(requisicao)
  const repositorios = await obterRepositorios()
  const barbearia = await resolverBarbeariaPublica(requisicao, repositorios.barbearias)
  const { tenant } = barbearia
  const clientId = barbearia.googleClientId || ambiente.googleClientId
  if (!verificarGoogle || !clientId) {
    throw new ErroHttp(503, 'LOGIN_GOOGLE_INDISPONIVEL', `Login com Google não configurado para a barbearia ${JSON.stringify(tenant)} (sem googleClientId nem GOOGLE_CLIENT_ID).`)
  }
  const conta = await verificarGoogle(exigirTexto(corpo, 'credencial'), clientId)
  await vincularNavegadorAConta(tenant, lerIdDoNavegadorSeHouver(requisicao), conta.email, repositorios)
  const expiraEm = agoraEmSegundos() + DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS
  const token = criarTokenDoCliente({ ...conta, tenant, expiraEm }, ambiente.sessionSecret)
  const perfil = await montarPerfil(tenant, conta.email, conta, ambiente.dataEncryptionKey, repositorios)
  return respostaJson(perfil, 200, { 'set-cookie': cookieDeCliente(token, requisicaoEhSegura(requisicao)) })
}

/** GET /cliente/perfil: conta (se entrou) ou só o cadastro do navegador, com o selo de contato confirmado. */
export const consultarPerfil: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const agora = agoraEmSegundos()
  const conta = lerContaDaRequisicao(requisicao, ambiente.sessionSecret, tenant, agora)
  const clienteId = identificarCliente(requisicao, ambiente.sessionSecret, tenant, agora)
  return respostaJson(await montarPerfil(tenant, clienteId, conta, ambiente.dataEncryptionKey, repositorios))
}

/** POST /cliente/sair: apaga o cookie da conta; o navegador volta a ser identificado pelo próprio ID. */
export const sairDaConta: ExecutorDeRota = async ({ requisicao }) =>
  respostaJson({ ok: true }, 200, { 'set-cookie': cookieDeClienteEncerrado(requisicaoEhSegura(requisicao)) })
