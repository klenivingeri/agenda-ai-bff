import type { ExecutorDeSql } from '../../db/pool.ts'
import type { ClienteDoc } from '../../models/documentos.ts'
import type { RepositorioClientes } from '../contratos.ts'
import { clienteDeLinha, type LinhaCliente } from './mapeadores.ts'

/** Cria ou substitui pelo `cliente_id` dentro do tenant; o id da linha criada primeiro é mantido. */
const UPSERT_CLIENTE = `
  INSERT INTO clientes (id, tenant, cliente_id, nome, telefone_cifrado, criado_em, email_cifrado, google_sub, telefone_hash)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  ON CONFLICT (tenant, cliente_id) DO UPDATE SET nome = EXCLUDED.nome, telefone_cifrado = EXCLUDED.telefone_cifrado, criado_em = EXCLUDED.criado_em, email_cifrado = EXCLUDED.email_cifrado, google_sub = EXCLUDED.google_sub, telefone_hash = EXCLUDED.telefone_hash`

/** Nome contém o termo, sem diferenciar caixa. `$2` já vem com `%` nas pontas e os curingas do termo escapados; vazio casa todos. */
const COM_NOME = 'tenant = $1 AND nome ILIKE $2'

/** Ordem do português (acentos e caixa), da collation `nome_ptbr` do esquema; o `id` desempata para a paginação nunca repetir nem pular. */
const EM_ORDEM_ALFABETICA = 'ORDER BY nome COLLATE nome_ptbr, id'

/** A barra invertida, `%` e `_` valem como texto no `ILIKE`, não como curinga. */
function padraoDeNome(busca: string): string {
  return `%${busca.replace(/[\\%_]/g, '\\$&')}%`
}

export class PostgresRepositorioClientes implements RepositorioClientes {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async listar(tenant: string): Promise<ClienteDoc[]> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1', [tenant])
    return rows.map(clienteDeLinha)
  }

  async listarPagina(tenant: string, busca: string, limite: number, deslocamento: number): Promise<ClienteDoc[]> {
    const sql = `SELECT * FROM clientes WHERE ${COM_NOME} ${EM_ORDEM_ALFABETICA} LIMIT $3 OFFSET $4`
    const { rows } = await this.executor.query<LinhaCliente>(sql, [tenant, padraoDeNome(busca), limite, deslocamento])
    return rows.map(clienteDeLinha)
  }

  async contar(tenant: string, busca: string): Promise<number> {
    const { rows } = await this.executor.query<{ total: number }>(`SELECT count(*)::int AS total FROM clientes WHERE ${COM_NOME}`, [tenant, padraoDeNome(busca)])
    return rows[0]?.total ?? 0
  }

  async listarPorTelefone(tenant: string, telefoneHash: string): Promise<ClienteDoc[]> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND (telefone_hash = $2 OR telefone_hash IS NULL)', [tenant, telefoneHash])
    return rows.map(clienteDeLinha)
  }

  async buscarPorClienteId(tenant: string, clienteId: string): Promise<ClienteDoc | null> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND cliente_id = $2', [tenant, clienteId])
    return rows[0] ? clienteDeLinha(rows[0]) : null
  }

  async buscarPorGoogleSub(tenant: string, googleSub: string): Promise<ClienteDoc | null> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND google_sub = $2', [tenant, googleSub])
    return rows[0] ? clienteDeLinha(rows[0]) : null
  }

  async listarPorClienteIds(tenant: string, clienteIds: readonly string[]): Promise<ClienteDoc[]> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND cliente_id = ANY($2::text[])', [tenant, clienteIds])
    return rows.map(clienteDeLinha)
  }

  async salvar(cliente: ClienteDoc): Promise<void> {
    const c = cliente
    const valores = [c._id.toHexString(), c.tenant, c.clienteId, c.nome, c.telefoneCifrado, c.criadoEm, c.emailCifrado ?? null, c.googleSub ?? null, c.telefoneHash ?? null]
    await this.executor.query(UPSERT_CLIENTE, valores)
  }

  async remover(tenant: string, clienteId: string): Promise<void> {
    await this.executor.query('DELETE FROM clientes WHERE tenant = $1 AND cliente_id = $2', [tenant, clienteId])
  }
}
