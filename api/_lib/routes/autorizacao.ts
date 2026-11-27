import type { PaginaDoPainel } from '../../../shared/permissoes.ts'
import type { ContextoDaRota } from '../http/roteador.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { exigirAcessoAPagina, membroDaSessao } from '../services/autenticacao.ts'

export interface AcessoAutorizado {
  membro: MembroEquipeDoc
  repositorios: Repositorios
}

/** Passo obrigatório de toda rota do painel: sessão válida e papel com acesso à página. O tenant vem do membro, nunca do cabeçalho. */
export async function autorizarPagina(contexto: ContextoDaRota, pagina: PaginaDoPainel): Promise<AcessoAutorizado> {
  const repositorios = await contexto.obterRepositorios()
  const agoraEmSegundos = Math.floor(Date.now() / 1000)
  const membro = await membroDaSessao(contexto.requisicao, contexto.ambiente.sessionSecret, repositorios.equipe, agoraEmSegundos)
  exigirAcessoAPagina(membro, pagina)
  return { membro, repositorios }
}
