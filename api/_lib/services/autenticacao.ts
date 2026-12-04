import { ehMarcaValida, MARCAS } from '../../../shared/marcas.ts'
import { VERSAO_DOS_TERMOS } from '../../../shared/termos.ts'
import { papelPodeAcessar, papelPodeAgendarPeloPainel, type PaginaDoPainel } from '../../../shared/permissoes.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { lerCookie, NOME_DO_COOKIE_DE_SESSAO } from '../http/cookies.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import type { RepositorioEquipe } from '../repositories/contratos.ts'
import type { ContaGoogle } from './googleVerificador.ts'
import { DURACAO_DA_SESSAO_SEGUNDOS, criarTokenDeSessao, lerTokenDeSessao } from './sessao.ts'

const MENSAGEM_ACESSO_NEGADO = 'Este e-mail não faz parte da equipe desta barbearia, ou o acesso dele está bloqueado. Peça a um admin para cadastrar ou liberar o seu e-mail.'

/**
 * Entra com a conta Google já verificada. Só vale quem está na equipe do tenant e ativo (o admin cadastra o e-mail antes). No primeiro
 * login grava o `sub` da conta; depois, só a mesma conta Google entra com aquele e-mail.
 */
export async function entrarMembroComGoogle(equipe: RepositorioEquipe, tenant: string, conta: ContaGoogle): Promise<MembroEquipeDoc> {
  const membro = await equipe.buscarPorEmail(tenant, conta.email)
  if (conta.desenvolvimento && membro?.ativo) return membro
  if (!membro?.ativo || (membro.googleSub && membro.googleSub !== conta.sub)) throw new ErroHttp(403, 'ACESSO_NEGADO', MENSAGEM_ACESSO_NEGADO)
  if (membro.googleSub) return membro
  await equipe.vincularGoogle(tenant, membro._id.toHexString(), conta.sub)
  return { ...membro, googleSub: conta.sub }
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

/** Grava que o admin aceitou os Termos. Só vale a versão vigente: quem manda uma versão antiga (página aberta antes de uma atualização) recebe 409 e vê os Termos de novo. */
export async function registrarAceiteDosTermos(equipe: RepositorioEquipe, membro: MembroEquipeDoc, versao: string, agora: Date): Promise<void> {
  if (versao !== VERSAO_DOS_TERMOS) throw new ErroHttp(409, 'TERMOS_DESATUALIZADOS', 'Os Termos de uso foram atualizados. Leia a versão atual e aceite de novo.')
  await equipe.registrarAceiteDosTermos(membro.tenant, membro._id.toHexString(), versao, agora)
}

/** Guarda a cor do tema do painel de quem está logado. Só valem as cores fixas do painel, sem as dos avisos (shared/marcas.ts). */
export async function alterarCorDoPainel(equipe: RepositorioEquipe, membro: MembroEquipeDoc, cor: string): Promise<void> {
  if (!ehMarcaValida(cor)) throw new ErroHttp(400, 'COR_INVALIDA', `Cor ${JSON.stringify(cor)} fora da lista. Use uma de: ${MARCAS.map((m) => m.cor).join(', ')}.`)
  await equipe.atualizarCorDoPainel(membro.tenant, membro._id.toHexString(), cor)
}
