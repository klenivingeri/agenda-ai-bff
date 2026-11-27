import type { SessaoDto } from '../../../shared/contracts.ts'
import { cookieDeSessao, cookieDeSessaoEncerrada, requisicaoEhSegura } from '../http/cookies.ts'
import { exigirTexto, lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { abrirSessao, alterarCorDoPainel, alterarSenha, entrar, membroDaSessao } from '../services/autenticacao.ts'
import { paraUsuarioSessaoDto } from '../services/mapeadores.ts'
import { resolverTenantPublico } from '../services/tenant.ts'

const agoraEmSegundos = (): number => Math.floor(Date.now() / 1000)

/** POST /auth/login: e-mail e senha da equipe. O tenant vem de x-tenant-id; a credencial é o que protege. */
export const entrarNoPainel: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const repositorios = await obterRepositorios()
  const tenant = await resolverTenantPublico(requisicao, repositorios.barbearias)
  const membro = await entrar(repositorios.equipe, tenant, exigirTexto(corpo, 'email'), exigirTexto(corpo, 'senha'))
  const token = abrirSessao(membro, ambiente.sessionSecret, agoraEmSegundos())
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto(membro) }
  return respostaJson(sessao, 200, { 'set-cookie': cookieDeSessao(token, requisicaoEhSegura(requisicao)) })
}

/** GET /auth/sessao: quem está logado agora. 401 se não há sessão válida. */
export const consultarSessao: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto(membro) }
  return respostaJson(sessao)
}

/** POST /auth/logout: apaga o cookie. Funciona mesmo sem sessão. */
export const sairDoPainel: ExecutorDeRota = async ({ requisicao }) =>
  respostaJson({ ok: true }, 200, { 'set-cookie': cookieDeSessaoEncerrada(requisicaoEhSegura(requisicao)) })

/** POST /auth/senha: troca a senha de quem está logado. */
export const trocarSenha: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  await alterarSenha(equipe, membro, exigirTexto(corpo, 'senhaAtual'), exigirTexto(corpo, 'novaSenha'))
  return respostaJson({ ok: true })
}

/** PUT /auth/tema: troca a cor do tema do painel de quem está logado e devolve a sessão atualizada. */
export const trocarTema: ExecutorDeRota = async ({ requisicao, ambiente, obterRepositorios }) => {
  const corpo = await lerCorpoJson(requisicao)
  const { equipe } = await obterRepositorios()
  const membro = await membroDaSessao(requisicao, ambiente.sessionSecret, equipe, agoraEmSegundos())
  const cor = exigirTexto(corpo, 'cor')
  await alterarCorDoPainel(equipe, membro, cor)
  const sessao: SessaoDto = { usuario: paraUsuarioSessaoDto({ ...membro, corDoPainel: cor }) }
  return respostaJson(sessao)
}
