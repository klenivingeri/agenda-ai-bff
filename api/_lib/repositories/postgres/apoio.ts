import { ObjectId } from 'mongodb'
import type { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg'

/**
 * Roda `trabalho` numa transação: confirma se terminar, desfaz se lançar erro. A conexão volta ao pool nos dois casos.
 * O erro original sempre sobe, mesmo que o próprio ROLLBACK falhe (conexão já perdida).
 */
export async function emTransacao<Resultado>(pool: Pool, trabalho: (conexao: PoolClient) => Promise<Resultado>): Promise<Resultado> {
  const conexao = await pool.connect()
  try {
    await conexao.query('BEGIN')
    const resultado = await trabalho(conexao)
    await conexao.query('COMMIT')
    return resultado
  } catch (erro) {
    await conexao.query('ROLLBACK').catch(() => undefined)
    throw erro
  } finally {
    conexao.release()
  }
}

/** Linhas que o UPDATE, o INSERT ou o DELETE tocou (o `pg` devolve `null` para comandos sem contagem). */
export const linhasAfetadas = (resultado: QueryResult<QueryResultRow>): number => resultado.rowCount ?? 0

/**
 * Texto hexadecimal minúsculo do id, ou `null` se não é um id válido. O Mongo comparava o ObjectId, então maiúsculas e
 * minúsculas davam no mesmo; a coluna é texto, então normalizamos antes de consultar.
 */
export function idNormalizado(id: string): string | null {
  return ObjectId.isValid(id) ? new ObjectId(id).toHexString() : null
}
