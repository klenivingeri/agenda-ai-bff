import { ehMarcaValida, MARCAS } from '../../../shared/marcas.ts'
import { papelPodeAcessar, papelPodeAgendarPeloPainel, type PaginaDoPainel } from '../../../shared/permissoes.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { lerCookie, NOME_DO_COOKIE_DE_SESSAO } from '../http/cookies.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import type { RepositorioEquipe } from '../repositories/contratos.ts'
import { normalizarEmail } from './provisionamento.ts'
import { conferirSenha, gerarHashDeSenha } from './senha.ts'
import { DURACAO_DA_SESSAO_SEGUNDOS, criarTokenDeSessao, lerTokenDeSessao } from './sessao.ts'

const MENSAGEM_CREDENCIAIS = 'E-mail ou senha incorretos.'

// Hash de uma senha qualquer, para gastar o mesmo tempo quando o e-mail não existe e não revelar
// pelo tempo de resposta quais e-mails estão cadastrados.
let hashParaEqualizarTempo: Promise<string> | null = null
const obterHashFalso = (): Promise<string> => (hashParaEqualizarTempo ??= gerarHashDeSenha('senha-falsa-para-equalizar'))

function credenciaisInvalidas(): ErroHttp {
  return new ErroHttp(401, 'CREDENCIAIS_INVALIDAS', MENSAGEM_CREDENCIAIS)
}

function emailOuNulo(email: string): string | null {
  try {
    return normalizarEmail(email)
  } catch {
    return null
  }
}

/** Confere e-mail e senha da equipe. Qualquer falha dá a mesma resposta (não diz se o e-mail existe) e conta como erro de credenciais. */
export async function entrar(equipe: RepositorioEquipe, tenant: string, email: string, senha: string): Promise<MembroEquipeDoc> {
  const normalizado = emailOuNulo(email)
  const membro = normalizado ? await equipe.buscarPorEmail(tenant, normalizado) : null
  const senhaConfere = await conferirSenha(senha, membro?.senhaHash ?? (await obterHashFalso()))
  if (!membro || !senhaConfere || !membro.ativo) throw credenciaisInvalidas()
  return membro
}

/** Token assinado para o cookie. Exemplo: `abrirSessao(membro, segredo, agoraEmSegundos)`. */
export function abrirSessao(membro: MembroEquipeDoc, segredo: string, agoraEmSegundos: number): string {
  const dados = { membroId: membro._id.toHexString(), tenant: membro.tenant, expiraEm: agoraEmSegundos + DURACAO_DA_SESSAO_SEGUNDOS }
  return criarTokenDeSessao(dados, segredo)
}

/**
 * Descobre quem está logado a partir do cookie. O membro é relido do banco a cada chamada, então desativar
 * alguém ou mudar o papel dele vale na hora, sem esperar o cookie vencer.
 */
export async function membroDaSessao(requisicao: Request, segredo: string, equipe: RepositorioEquipe, agoraEmSegundos: number): Promise<MembroEquipeDoc> {
  const token = lerCookie(requisicao, NOME_DO_COOKIE_DE_SESSAO)
  if (!token) throw new ErroHttp(401, 'SESSAO_AUSENTE', 'Faça login para continuar.')
  const leitura = lerTokenDeSessao(token, segredo, agoraEmSegundos)
  if (leitura.estado === 'expirada') throw new ErroHttp(401, 'SESSAO_EXPIRADA', 'Sua sessão expirou. Entre de novo.')
  if (leitura.estado === 'invalida') throw new ErroHttp(401, 'SESSAO_INVALIDA', 'Sessão inválida. Entre de novo.')
  const membro = await equipe.buscarPorId(leitura.dados.tenant, leitura.dados.membroId)
  if (membro?.ativo) return membro
  throw new ErroHttp(401, 'SESSAO_INVALIDA', 'Sessão inválida. Entre de novo.')
}

/** Barra quem não tem papel para a página. Toda rota protegida do BFF chama isto depois de `membroDaSessao`. */
export function exigirAcessoAPagina(membro: MembroEquipeDoc, pagina: PaginaDoPainel): void {
  if (papelPodeAcessar(membro.papel, pagina)) return
  throw new ErroHttp(403, 'SEM_PERMISSAO', `Papel ${membro.papel} sem acesso a "${pagina}". Peça a um administrador.`)
}

export function exigirPapelQueAgenda(membro: MembroEquipeDoc): void {
  if (papelPodeAgendarPeloPainel(membro.papel)) return
  throw new ErroHttp(403, 'SEM_PERMISSAO', `Papel ${membro.papel} não agenda pelo painel. Peça a um administrador ou gerente.`)
}

/** Troca a senha de quem está logado, exigindo a atual. */
export async function alterarSenha(equipe: RepositorioEquipe, membro: MembroEquipeDoc, senhaAtual: string, novaSenha: string): Promise<void> {
  if (!(await conferirSenha(senhaAtual, membro.senhaHash))) {
    throw new ErroHttp(403, 'SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta.')
  }
  const novoHash = await gerarHashDeSenha(novaSenha).catch((erro: Error) => {
    throw new ErroHttp(400, 'SENHA_FRACA', erro.message)
  })
  await equipe.atualizarSenha(membro.tenant, membro._id.toHexString(), novoHash)
}

/** Guarda a cor do tema do painel de quem está logado. Só valem as cores fixas do painel, sem as dos avisos (shared/marcas.ts). */
export async function alterarCorDoPainel(equipe: RepositorioEquipe, membro: MembroEquipeDoc, cor: string): Promise<void> {
  if (!ehMarcaValida(cor)) throw new ErroHttp(400, 'COR_INVALIDA', `Cor ${JSON.stringify(cor)} fora da lista. Use uma de: ${MARCAS.map((m) => m.cor).join(', ')}.`)
  await equipe.atualizarCorDoPainel(membro.tenant, membro._id.toHexString(), cor)
}
