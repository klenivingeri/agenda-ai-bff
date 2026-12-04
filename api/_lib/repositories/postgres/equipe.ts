import type { ExecutorDeSql } from '../../db/pool.ts'
import type { MembroEquipeDoc } from '../../models/documentos.ts'
import type { RepositorioEquipe } from '../contratos.ts'
import { idNormalizado } from './apoio.ts'
import { emJson, membroDeLinha, type LinhaMembro } from './mapeadores.ts'

const INSERIR_MEMBRO = `
  INSERT INTO equipe (id, tenant, nome, email, google_sub, papel, ativo, atende, horarios, folgas, permissoes, cor_do_painel, criado_em)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, $12, $13)`

const ATUALIZAR_MEMBRO = `
  UPDATE equipe SET nome = $3, email = $4, google_sub = $5, papel = $6, ativo = $7, atende = $8,
    horarios = $9::jsonb, folgas = $10::jsonb, permissoes = $11::jsonb, cor_do_painel = $12, criado_em = $13
  WHERE tenant = $2 AND id = $1`

function valoresDoMembro(membro: MembroEquipeDoc): unknown[] {
  const m = membro
  return [m._id.toHexString(), m.tenant, m.nome, m.email, m.googleSub ?? null, m.papel, m.ativo, m.atende, emJson(m.horarios), emJson(m.folgas), emJson(m.permissoes), m.corDoPainel ?? null, m.criadoEm]
}

export class PostgresRepositorioEquipe implements RepositorioEquipe {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  private async listarONde(filtro: string, tenant: string): Promise<MembroEquipeDoc[]> {
    const { rows } = await this.executor.query<LinhaMembro>(`SELECT * FROM equipe WHERE tenant = $1 ${filtro} ORDER BY nome`, [tenant])
    return rows.map(membroDeLinha)
  }

  listarBarbeirosAtivos(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.listarONde('AND ativo AND atende', tenant)
  }

  listar(tenant: string): Promise<MembroEquipeDoc[]> {
    return this.listarONde('', tenant)
  }

  async buscarPorEmail(tenant: string, email: string): Promise<MembroEquipeDoc | null> {
    const { rows } = await this.executor.query<LinhaMembro>('SELECT * FROM equipe WHERE tenant = $1 AND email = $2', [tenant, email])
    return rows[0] ? membroDeLinha(rows[0]) : null
  }

  async buscarPorId(tenant: string, id: string): Promise<MembroEquipeDoc | null> {
    const idDaLinha = idNormalizado(id)
    if (!idDaLinha) return null
    const { rows } = await this.executor.query<LinhaMembro>('SELECT * FROM equipe WHERE tenant = $1 AND id = $2', [tenant, idDaLinha])
    return rows[0] ? membroDeLinha(rows[0]) : null
  }

  async vincularGoogle(tenant: string, id: string, googleSub: string): Promise<void> {
    await this.executor.query('UPDATE equipe SET google_sub = $3 WHERE tenant = $1 AND id = $2', [tenant, idNormalizado(id), googleSub])
  }

  async atualizarCorDoPainel(tenant: string, id: string, cor: string): Promise<void> {
    await this.executor.query('UPDATE equipe SET cor_do_painel = $3 WHERE tenant = $1 AND id = $2', [tenant, idNormalizado(id), cor])
  }

  async registrarAceiteDosTermos(tenant: string, id: string, versao: string, em: Date): Promise<void> {
    await this.executor.query('UPDATE equipe SET termos_versao = $3, termos_aceitos_em = $4 WHERE tenant = $1 AND id = $2', [tenant, idNormalizado(id), versao, em])
  }

  async criar(membro: MembroEquipeDoc): Promise<void> {
    await this.executor.query(INSERIR_MEMBRO, valoresDoMembro(membro))
  }

  /** Substitui pelo id, dentro do tenant. */
  async salvar(membro: MembroEquipeDoc): Promise<void> {
    await this.executor.query(ATUALIZAR_MEMBRO, valoresDoMembro(membro))
  }
}
