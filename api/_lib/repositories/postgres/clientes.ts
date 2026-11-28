import type { ExecutorDeSql } from '../../db/pool.ts'
import type { ClienteDoc } from '../../models/documentos.ts'
import type { RepositorioClientes } from '../contratos.ts'
import { clienteDeLinha, type LinhaCliente } from './mapeadores.ts'

/** Cria ou substitui pelo `cliente_id` dentro do tenant; o id da linha criada primeiro é mantido. */
const UPSERT_CLIENTE = `
  INSERT INTO clientes (id, tenant, cliente_id, nome, telefone_cifrado, contato_confirmado_em, contato_confirmado_por, criado_em)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  ON CONFLICT (tenant, cliente_id) DO UPDATE SET nome = EXCLUDED.nome, telefone_cifrado = EXCLUDED.telefone_cifrado,
    contato_confirmado_em = EXCLUDED.contato_confirmado_em, contato_confirmado_por = EXCLUDED.contato_confirmado_por, criado_em = EXCLUDED.criado_em`

export class PostgresRepositorioClientes implements RepositorioClientes {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async listar(tenant: string): Promise<ClienteDoc[]> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1', [tenant])
    return rows.map(clienteDeLinha)
  }

  async buscarPorClienteId(tenant: string, clienteId: string): Promise<ClienteDoc | null> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND cliente_id = $2', [tenant, clienteId])
    return rows[0] ? clienteDeLinha(rows[0]) : null
  }

  async listarPorClienteIds(tenant: string, clienteIds: readonly string[]): Promise<ClienteDoc[]> {
    const { rows } = await this.executor.query<LinhaCliente>('SELECT * FROM clientes WHERE tenant = $1 AND cliente_id = ANY($2::text[])', [tenant, clienteIds])
    return rows.map(clienteDeLinha)
  }

  async salvar(cliente: ClienteDoc): Promise<void> {
    const c = cliente
    const valores = [c._id.toHexString(), c.tenant, c.clienteId, c.nome, c.telefoneCifrado, c.contatoConfirmadoEm, c.contatoConfirmadoPor?.toHexString() ?? null, c.criadoEm]
    await this.executor.query(UPSERT_CLIENTE, valores)
  }

  async remover(tenant: string, clienteId: string): Promise<void> {
    await this.executor.query('DELETE FROM clientes WHERE tenant = $1 AND cliente_id = $2', [tenant, clienteId])
  }
}
