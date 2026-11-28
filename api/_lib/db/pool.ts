import { Pool, type QueryResult, type QueryResultRow } from 'pg'

const MAXIMO_DE_CONEXOES = 10
const OCIOSA_MS = 30_000

/** O que os repositórios precisam do banco: serve tanto para o `Pool` quanto para uma conexão presa a uma transação. */
export interface ExecutorDeSql {
  query<Linha extends QueryResultRow>(texto: string, valores?: readonly unknown[]): Promise<QueryResult<Linha>>
}

/**
 * Pool de conexões do PostgreSQL. O servidor da VM é um processo único e duradouro, então o pool vive o processo todo
 * (ao contrário da função serverless, que reaproveitava uma conexão só). `sslmode` e as demais opções vêm da própria URL.
 * O listener de erro é obrigatório: sem ele, uma conexão ociosa derrubada pelo banco encerraria o processo inteiro.
 */
export function criarPool(databaseUrl: string): Pool {
  const pool = new Pool({ connectionString: databaseUrl, max: MAXIMO_DE_CONEXOES, idleTimeoutMillis: OCIOSA_MS })
  pool.on('error', (erro) => console.error('[db] conexão ociosa falhou:', erro.message))
  return pool
}

/** Código do PostgreSQL para violação de UNIQUE. */
const CODIGO_DE_CHAVE_DUPLICADA = '23505'

/** `true` se o erro é uma violação de UNIQUE; com `restricao`, só daquela restrição. */
export function foiChaveDuplicada(erro: unknown, restricao?: string): boolean {
  if (typeof erro !== 'object' || erro === null) return false
  const { code, constraint } = erro as { code?: unknown; constraint?: unknown }
  if (code !== CODIGO_DE_CHAVE_DUPLICADA) return false
  return restricao === undefined || constraint === restricao
}
