import { cookieDeCliente, cookieDeClienteEncerrado, requisicaoEhSegura } from '../http/cookies.ts'
import { exigirTexto, lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { lerIdDoNavegador } from '../services/agendamento/validacaoPedido.ts'
import { entrarNaConta, montarPerfil } from '../services/cliente/contaDoCliente.ts'
import { identificarCliente, lerContaDaRequisicao } from '../services/cliente/identidade.ts'
import { prepararLoginGoogle } from '../services/googleVerificador.ts'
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
  const { verificar, clientId } = prepararLoginGoogle(barbearia, ambiente, verificarGoogle)
  const conta = await verificar(exigirTexto(corpo, 'credencial'), clientId)
  const clienteId = await entrarNaConta(tenant, lerIdDoNavegadorSeHouver(requisicao), conta, ambiente.dataEncryptionKey, repositorios)
  const expiraEm = agoraEmSegundos() + DURACAO_DA_SESSAO_DO_CLIENTE_SEGUNDOS
  const token = criarTokenDoCliente({ clienteId, email: conta.email, nome: conta.nome, tenant, expiraEm }, ambiente.sessionSecret)
  const perfil = await montarPerfil(tenant, clienteId, conta, ambiente.dataEncryptionKey, repositorios)
  return respostaJson(perfil, 200, { 'set-cookie': cookieDeCliente(token, requisicaoEhSegura(requisicao)) })
}

/** GET /cliente/perfil: conta (se entrou) ou só o cadastro do navegador, com o selo de verificado (conta Google). */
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
