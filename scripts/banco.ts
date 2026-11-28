import { MongoClient, type Db } from 'mongodb'
import type { Pool } from 'pg'
import { lerAmbiente } from '../api/_lib/ambiente.ts'
import { criarPool } from '../api/_lib/db/pool.ts'
import type { Repositorios } from '../api/_lib/repositories/contratos.ts'
import { criarRepositoriosPostgres } from '../api/_lib/repositories/postgres/index.ts'

/** Abre o Mongo (origem antiga), executa a tarefa e sempre fecha a conexão. Só `db:migrar` usa; sai junto com ele. */
export async function comBanco<Resultado>(tarefa: (db: Db) => Promise<Resultado>): Promise<Resultado> {
  const { mongodbUri, mongodbDb } = lerAmbiente(process.env)
  if (!mongodbUri || !mongodbDb) {
    throw new Error(`Este script usa o Mongo (recebido: MONGODB_URI ${mongodbUri ? 'definida' : 'ausente'}, MONGODB_DB ${mongodbDb ? 'definida' : 'ausente'}). Esperado: as duas variáveis do Mongo.`)
  }
  const cliente = await new MongoClient(mongodbUri).connect()
  try {
    return await tarefa(cliente.db(mongodbDb))
  } finally {
    await cliente.close()
  }
}

/** Abre o pool do PostgreSQL (`DATABASE_URL`), executa a tarefa e sempre o encerra, senão o script não termina. */
export async function comPool<Resultado>(tarefa: (pool: Pool) => Promise<Resultado>): Promise<Resultado> {
  const pool = criarPool(lerAmbiente(process.env).databaseUrl)
  try {
    return await tarefa(pool)
  } finally {
    await pool.end()
  }
}

/** Repositórios do PostgreSQL (`DATABASE_URL`), fechando a conexão ao terminar. */
export function comRepositorios<Resultado>(tarefa: (repositorios: Repositorios) => Promise<Resultado>): Promise<Resultado> {
  return comPool((pool) => tarefa(criarRepositoriosPostgres(pool)))
}

/** Mostra a mensagem do erro (sem stack) e sai com código 1. */
export function terminarComErro(erro: unknown): never {
  console.error(erro instanceof Error ? erro.message : erro)
  process.exit(1)
}
