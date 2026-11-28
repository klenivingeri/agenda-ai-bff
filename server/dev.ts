import { createServer } from 'node:http'
import { criarAplicacaoPadrao, type AplicacaoFetch } from '../api/_lib/aplicacao.ts'
import { enviarResposta, paraRequisicao } from './adaptador.ts'

/**
 * Servidor local do BFF: o mesmo `fetch` que roda em produção, atrás de um `node:http`.
 * O Vite repassa `/api` para cá (vite.config.ts). Rode com `npm run api:dev`.
 */

const PORTA_PADRAO = 3001

function criarServidor(aplicacao: AplicacaoFetch) {
  return createServer((entrada, saida) => {
    paraRequisicao(entrada)
      .then(aplicacao)
      .then((resposta) => enviarResposta(resposta, saida))
      .catch((erro: unknown) => {
        console.error('[dev] falha ao atender a requisição', erro)
        saida.statusCode = 500
        saida.end()
      })
  })
}

const porta = Number(process.env.API_PORT ?? PORTA_PADRAO)
criarServidor(criarAplicacaoPadrao()).listen(porta, () => console.log(`[api] http://localhost:${porta}/api`))
