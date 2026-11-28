import type { ExecutorDeSql } from '../../db/pool.ts'
import type { InscricaoPushDoc } from '../../models/documentos.ts'
import type { RepositorioInscricoesPush } from '../contratos.ts'
import { inscricaoPushDeLinha, type LinhaInscricaoPush } from './mapeadores.ts'

/** O mesmo aparelho (`endpoint`) que troca de dono ou de chaves só atualiza a linha: não duplica, e o id original fica. */
const UPSERT_INSCRICAO = `
  INSERT INTO inscricoes_push (id, tenant, tipo, dono_id, endpoint, chave_p256dh, chave_auth, criado_em)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  ON CONFLICT (tenant, endpoint) DO UPDATE SET tipo = EXCLUDED.tipo, dono_id = EXCLUDED.dono_id,
    chave_p256dh = EXCLUDED.chave_p256dh, chave_auth = EXCLUDED.chave_auth, criado_em = EXCLUDED.criado_em`

export class PostgresRepositorioInscricoesPush implements RepositorioInscricoesPush {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async salvar(inscricao: InscricaoPushDoc): Promise<void> {
    const i = inscricao
    await this.executor.query(UPSERT_INSCRICAO, [i._id.toHexString(), i.tenant, i.tipo, i.donoId, i.endpoint, i.chaveP256dh, i.chaveAuth, i.criadoEm])
  }

  async listarDoDono(tenant: string, tipo: InscricaoPushDoc['tipo'], donoId: string): Promise<InscricaoPushDoc[]> {
    const { rows } = await this.executor.query<LinhaInscricaoPush>('SELECT * FROM inscricoes_push WHERE tenant = $1 AND tipo = $2 AND dono_id = $3', [tenant, tipo, donoId])
    return rows.map(inscricaoPushDeLinha)
  }

  async remover(tenant: string, endpoint: string): Promise<void> {
    await this.executor.query('DELETE FROM inscricoes_push WHERE tenant = $1 AND endpoint = $2', [tenant, endpoint])
  }
}
