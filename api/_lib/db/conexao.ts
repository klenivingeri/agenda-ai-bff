import { MongoClient, type Db } from 'mongodb'

/**
 * Cria o provedor do banco. A conexão nasce na primeira chamada e é reaproveitada entre invocações
 * da função serverless, para não esgotar as conexões do Atlas. Se a conexão falhar, a próxima chamada tenta de novo.
 */
export function criarProvedorDeBanco(banco: { uri: string; db: string }): () => Promise<Db> {
  let conexao: Promise<Db> | null = null
  return () => {
    conexao ??= new MongoClient(banco.uri)
      .connect()
      .then((cliente) => cliente.db(banco.db))
      .catch((erro: unknown) => {
        conexao = null
        throw erro
      })
    return conexao
  }
}
