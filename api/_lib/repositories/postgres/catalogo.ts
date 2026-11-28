import type { ExecutorDeSql } from '../../db/pool.ts'
import type { CategoriaDoc, ServicoDoc } from '../../models/documentos.ts'
import type { RepositorioCatalogo } from '../contratos.ts'
import { idNormalizado } from './apoio.ts'
import { categoriaDeLinha, emJson, servicoDeLinha, type LinhaCategoria, type LinhaServico } from './mapeadores.ts'

const UPSERT_CATEGORIA = `
  INSERT INTO categorias (id, tenant, nome, ordem, subcategorias, ativa) VALUES ($1, $2, $3, $4, $5, $6)
  ON CONFLICT (id) DO UPDATE SET nome = EXCLUDED.nome, ordem = EXCLUDED.ordem, subcategorias = EXCLUDED.subcategorias, ativa = EXCLUDED.ativa
  WHERE categorias.tenant = EXCLUDED.tenant`

const UPSERT_SERVICO = `
  INSERT INTO servicos (id, tenant, categoria_id, subcategoria, nome, descricao, preco, duracao_base_min, ordem, ativo, restricao_combinacao, perguntas)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb)
  ON CONFLICT (id) DO UPDATE SET categoria_id = EXCLUDED.categoria_id, subcategoria = EXCLUDED.subcategoria, nome = EXCLUDED.nome,
    descricao = EXCLUDED.descricao, preco = EXCLUDED.preco, duracao_base_min = EXCLUDED.duracao_base_min, ordem = EXCLUDED.ordem,
    ativo = EXCLUDED.ativo, restricao_combinacao = EXCLUDED.restricao_combinacao, perguntas = EXCLUDED.perguntas
  WHERE servicos.tenant = EXCLUDED.tenant`

/** Em todas as listagens a ordem de exibição vem primeiro; o nome só desempata. */
const ORDEM = 'ORDER BY ordem, nome'

export class PostgresRepositorioCatalogo implements RepositorioCatalogo {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  private async listarCategoriasONde(filtro: string, tenant: string): Promise<CategoriaDoc[]> {
    const { rows } = await this.executor.query<LinhaCategoria>(`SELECT * FROM categorias WHERE tenant = $1 ${filtro} ${ORDEM}`, [tenant])
    return rows.map(categoriaDeLinha)
  }

  private async listarServicosONde(filtro: string, tenant: string): Promise<ServicoDoc[]> {
    const { rows } = await this.executor.query<LinhaServico>(`SELECT * FROM servicos WHERE tenant = $1 ${filtro} ${ORDEM}`, [tenant])
    return rows.map(servicoDeLinha)
  }

  listarCategoriasAtivas(tenant: string): Promise<CategoriaDoc[]> {
    return this.listarCategoriasONde('AND ativa', tenant)
  }

  listarServicosAtivos(tenant: string): Promise<ServicoDoc[]> {
    return this.listarServicosONde('AND ativo', tenant)
  }

  listarCategorias(tenant: string): Promise<CategoriaDoc[]> {
    return this.listarCategoriasONde('', tenant)
  }

  listarServicos(tenant: string): Promise<ServicoDoc[]> {
    return this.listarServicosONde('', tenant)
  }

  async buscarCategoria(tenant: string, id: string): Promise<CategoriaDoc | null> {
    const idDaLinha = idNormalizado(id)
    if (!idDaLinha) return null
    const { rows } = await this.executor.query<LinhaCategoria>('SELECT * FROM categorias WHERE tenant = $1 AND id = $2', [tenant, idDaLinha])
    return rows[0] ? categoriaDeLinha(rows[0]) : null
  }

  async buscarServico(tenant: string, id: string): Promise<ServicoDoc | null> {
    const idDaLinha = idNormalizado(id)
    if (!idDaLinha) return null
    const { rows } = await this.executor.query<LinhaServico>('SELECT * FROM servicos WHERE tenant = $1 AND id = $2', [tenant, idDaLinha])
    return rows[0] ? servicoDeLinha(rows[0]) : null
  }

  async salvarCategoria(categoria: CategoriaDoc): Promise<void> {
    const { _id, tenant, nome, ordem, subcategorias, ativa } = categoria
    await this.executor.query(UPSERT_CATEGORIA, [_id.toHexString(), tenant, nome, ordem, subcategorias, ativa])
  }

  async salvarServico(servico: ServicoDoc): Promise<void> {
    const s = servico
    const valores = [s._id.toHexString(), s.tenant, s.categoriaId.toHexString(), s.subcategoria, s.nome, s.descricao, s.preco, s.duracaoBaseMin, s.ordem, s.ativo, s.restricaoCombinacao, emJson(s.perguntas)]
    await this.executor.query(UPSERT_SERVICO, valores)
  }
}
