import { MongoClient, type Db } from 'mongodb'
import { lerAmbiente } from '../api/_lib/ambiente.ts'

/** Abre o banco, executa a tarefa e sempre fecha a conexão, senão o script não termina. */
export async function comBanco<Resultado>(tarefa: (db: Db) => Promise<Resultado>): Promise<Resultado> {
  const ambiente = lerAmbiente(process.env)
  const cliente = await new MongoClient(ambiente.mongodbUri).connect()
  try {
    return await tarefa(cliente.db(ambiente.mongodbDb))
  } finally {
    await cliente.close()
  }
}

/** Mostra a mensagem do erro (sem stack) e sai com código 1. */
export function terminarComErro(erro: unknown): never {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exit(1)
}
