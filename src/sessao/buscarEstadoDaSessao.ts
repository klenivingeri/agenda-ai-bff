import { consultarSessao } from '@/services/autenticacaoService.ts'
import { estadoAposFalha, type EstadoDaSessao } from './estadoDaSessao.ts'

/** Consulta a sessão no servidor e já devolve o estado da tela, sem nunca lançar erro. */
export async function buscarEstadoDaSessao(): Promise<EstadoDaSessao> {
  try {
    return { situacao: 'autenticado', usuario: (await consultarSessao()).usuario }
  } catch (erro) {
    return estadoAposFalha(erro)
  }
}
