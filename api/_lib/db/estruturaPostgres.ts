import { readFile } from 'node:fs/promises'
import type { ExecutorDeSql } from './pool.ts'

const CAMINHO_DO_ESQUEMA = new URL('./esquema.sql', import.meta.url)

/**
 * Cria ou atualiza as tabelas e os índices do `esquema.sql`. Pode rodar quantas vezes quiser: é idempotente.
 * Devolve os nomes das tabelas do banco, para o script mostrar o que existe.
 * Exemplo: `await aplicarEstruturaPostgres(criarPool(ambiente.databaseUrl))`.
 */
export async function aplicarEstruturaPostgres(executor: ExecutorDeSql): Promise<string[]> {
  await executor.query(await readFile(CAMINHO_DO_ESQUEMA, 'utf8'))
  const { rows } = await executor.query<{ tablename: string }>('SELECT tablename FROM pg_tables WHERE schemaname = current_schema() ORDER BY tablename')
  return rows.map((linha) => linha.tablename)
}
