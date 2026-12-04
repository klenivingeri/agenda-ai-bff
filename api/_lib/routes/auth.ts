import type { SessaoDto } from '../../../shared/contracts.ts'
import { VERSAO_DOS_TERMOS } from '../../../shared/termos.ts'
import { cookieDeSessao, cookieDeSessaoEncerrada, requisicaoEhSegura } from '../http/cookies.ts'
import { exigirTexto, lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { abrirSessao, alterarCorDoPainel, entrarMembroComGoogle, membroDaSessao, registrarAceiteDosTermos } from '../services/autenticacao.ts'
import { prepararLoginGoogle } from '../services/googleVerificador.ts'
import { paraUsuarioSessaoDto } from '../services/mapeadores.ts'
import { resolverBarbeariaPublica } from '../services/tenant.ts'

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)

/** POST /auth/google: troca a credencial do Google pelo cookie da equipe. Só entra quem o admin cadastrou pelo e-mail (o tenant vem do host). */
export const entrarNoPainel: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios, verificarGoogle }) => {
  const corpo = await lerCorpoJson(requisicao)
  const repositorios = await obterRepositorios()
  const barbearia = await resolverBarbeariaPublica(requisicao, repositorios.barbearias)
  const { verificar, clientId } = prepararLoginGoogle(barbearia, ambiente, verificarGoogle)
  const conta = await verificar(exigirTexto(corpo, 'credencial'), clientId)
  const membro = await entrarMembroComGoogle(repositorios.equipe, barbearia.tenant, conta)
  const token = abrirSessao(membro, ambiente.sessionSecret, agoraEmSegundos())
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto(membro, ambiente.exigirAceiteDosTermos) }
  return respostaJson(sessao, 200, { 'set-cookie': cookieDeSessao(token, requisicaoEhSegura(requisicao)) })
}

/** GET /auth/sessao: quem está logado agora. 401 se não há sessão válida. */
export const consultarSessao: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto(membro, ambiente.exigirAceiteDosTermos) }
  return respostaJson(sessao)
}

/** POST /auth/logout: apaga o cookie. Funciona mesmo sem sessão. */
export const sairDoPainel: ExecutorDeRota = async ({ requisicao }) =>
  respostaJson({ ok: true }, 200, { 'set-cookie': cookieDeSessaoEncerrada(requisicaoEhSegura(requisicao)) })

/** PUT /auth/tema: troca a cor do tema do painel de quem está logado e devolve a sessão atualizada. */
export const trocarTema: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  const cor = exigirTexto(corpo, 'cor')
  await alterarCorDoPainel(equipe, membro, cor)
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto({ ...membro, corDoPainel: cor }, ambiente.exigirAceiteDosTermos) }
  return respostaJson(sessao)
}

/** POST /auth/aceite-termos: o admin aceita os Termos de uso na versão que leu. Devolve a sessão atualizada (sem a pendência). */
export const aceitarTermos: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  const agora = new Date()
  await registrarAceiteDosTermos(equipe, membro, exigirTexto(corpo, 'versao'), agora)
  const aceito = { ...membro, termosAceitos: { versao: VERSAO_DOS_TERMOS, em: agora } }
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto(aceito, ambiente.exigirAceiteDosTermos) }
  return respostaJson(sessao)
}
