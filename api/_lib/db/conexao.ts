import { MongoClient, type Db } from 'mongodb'
import type { Ambiente } from '../ambiente.ts'

/**
 * Cria o provedor do banco. A conexão nasce na primeira chamada e é reaproveitada entre invocações
 * da função serverless, para não esgotar as conexões do Atlas. Se a conexão falhar, a próxima chamada tenta de novo.
 */
export function criarProvedorDeBanco(ambiente: Pick<Ambiente, 'mongodbUri' | 'mongodbDb'>): () => Promise<Db> {
  let conexao: Promise<Db> | null = null
  return () => {
    conexao ??= new MongoClient(ambiente.mongodbUri)
      .connect()
      .then((cliente) => cliente.db(ambiente.mongodbDb))
      .catch((erro: unknown) => {
        conexao = null
        throw erro
      })
    return conexao
  }
}
