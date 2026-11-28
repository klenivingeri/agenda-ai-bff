import { bancoDoAmbiente, lerAmbiente, type Ambiente } from './ambiente.ts'
import { criarProvedorDeBanco } from './db/conexao.ts'
import { criarPool } from './db/pool.ts'
import { respostaDeErro } from './http/respostas.ts'
import { extrairCaminho, localizarRota, type TabelaDeRotas } from './http/roteador.ts'
import type { Repositorios } from './repositories/contratos.ts'
import { criarRepositoriosMongo } from './repositories/mongo.ts'
import { criarRepositoriosPostgres } from './repositories/postgres/index.ts'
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

/**
 * Repositórios do banco configurado: PostgreSQL com `DATABASE_URL`, senão Mongo (transição da migração).
 * Nos dois casos a conexão é criada uma vez e reaproveitada.
 */
export function criarProvedorDeRepositorios(ambiente: Ambiente): () => Promise<Repositorios> {
  const banco = bancoDoAmbiente(ambiente)
  if (banco.tipo === 'postgres') {
    const repositorios = criarRepositoriosPostgres(criarPool(banco.url))
    return async () => repositorios
  }
  const obterBanco = criarProvedorDeBanco(banco)
  return async () => criarRepositoriosMongo(await obterBanco())
}

/**
 * Aplicação de produção e de desenvolvimento: ambiente real e o banco configurado. Quem precisa dos repositórios fora das
 * rotas (o servidor da VM, na checagem de domínio) cria o provedor e o passa aqui, para haver uma conexão só.
 */
export function criarAplicacaoPadrao(obterRepositoriosDoChamador?: () => Promise<Repositorios>): AplicacaoFetch {
  const ambiente = lerAmbiente(process.env)
  const obterRepositorios = obterRepositoriosDoChamador ?? criarProvedorDeRepositorios(ambiente)
  return criarAplicacao({ ambiente, obterRepositorios, rotas: ROTAS, verificarGoogle: criarVerificadorGoogle(), transportarPush: transportarPorWebPush })
}
