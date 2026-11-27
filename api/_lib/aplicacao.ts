import { lerAmbiente, type Ambiente } from './ambiente.ts'
import { criarProvedorDeBanco } from './db/conexao.ts'
import { respostaDeErro } from './http/respostas.ts'
import { extrairCaminho, localizarRota, type TabelaDeRotas } from './http/roteador.ts'
import type { Repositorios } from './repositories/contratos.ts'
import { criarRepositoriosMongo } from './repositories/mongo.ts'
import { ROTAS } from './routes/index.ts'
import { criarVerificadorGoogle, type VerificadorGoogle } from './services/googleVerificador.ts'
import { transportarPorWebPush, type TransportePush } from './services/push/envio.ts'

export interface DependenciasDaAplicacao {
  ambiente: Ambiente
  obterRepositorios: () => Promise<Repositorios>
  rotas: TabelaDeRotas
  verificarGoogle?: VerificadorGoogle
  transportarPush?: TransportePush
}

export type AplicacaoFetch = (requisicao: Request) => Promise<Response>

/** Monta o `fetch` da API com as dependências injetadas. Qualquer erro vira resposta padronizada. */
export function criarAplicacao(dependencias: DependenciasDaAplicacao): AplicacaoFetch {
  const { ambiente, obterRepositorios, rotas, verificarGoogle, transportarPush } = dependencias
  return async (requisicao) => {
    try {
      const caminho = extrairCaminho(requisicao.url)
      const { executar, parametros } = localizarRota(rotas, requisicao.method, caminho)
      return await executar({ requisicao, caminho, parametros, ambiente, obterRepositorios, verificarGoogle, transportarPush })
    } catch (erro) {
      return respostaDeErro(erro)
    }
  }
}

/** Aplicação de produção e de desenvolvimento: ambiente real e Mongo. A conexão é criada uma vez e reaproveitada. */
export function criarAplicacaoPadrao(): AplicacaoFetch {
  const ambiente = lerAmbiente(process.env)
  const obterBanco = criarProvedorDeBanco(ambiente)
  const obterRepositorios = async () => criarRepositoriosMongo(await obterBanco())
  return criarAplicacao({ ambiente, obterRepositorios, rotas: ROTAS, verificarGoogle: criarVerificadorGoogle(), transportarPush: transportarPorWebPush })
}
