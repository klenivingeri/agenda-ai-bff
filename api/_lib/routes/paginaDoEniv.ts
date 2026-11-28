import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { montarPaginaDoEniv } from '../services/paginaDoEniv.ts'

/** Curto: o dono cadastra um cliente ou o WhatsApp e quer ver na página em poucos minutos. */
const CACHE_DA_PAGINA = 'public, max-age=60, s-maxage=300, stale-while-revalidate=600'

/** GET /eniv/pagina: o que a página de apresentação do Eniv mostra além do texto fixo (clientes da vitrine e WhatsApp). */
export const consultarPaginaDoEniv: ExecutorDeRota = async ({ obterRepositorios }) =>
  respostaJson(await montarPaginaDoEniv(await obterRepositorios()), 200, { 'cache-control': CACHE_DA_PAGINA })
