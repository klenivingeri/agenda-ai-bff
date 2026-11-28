import type { ExecutorDeSql } from '../../db/pool.ts'
import type { EstatisticaMensalDoc } from '../../models/documentos.ts'
import type { RepositorioEstatisticas } from '../contratos.ts'
import { emJson, estatisticaMensalDeLinha, type LinhaEstatisticaMensal } from './mapeadores.ts'

/** `DO NOTHING`: dois pedidos fechando o mesmo mês ao mesmo tempo não duplicam nem sobrescrevem. */
const FECHAR_MES = `
  INSERT INTO estatisticas_mensais (id, tenant, mes, servicos, fechado_em) VALUES ($1, $2, $3, $4::jsonb, $5)
  ON CONFLICT (tenant, mes) DO NOTHING`

export class PostgresRepositorioEstatisticas implements RepositorioEstatisticas {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async listarMensais(tenant: string): Promise<EstatisticaMensalDoc[]> {
    const { rows } = await this.executor.query<LinhaEstatisticaMensal>('SELECT * FROM estatisticas_mensais WHERE tenant = $1 ORDER BY mes', [tenant])
    return rows.map(estatisticaMensalDeLinha)
  }

  /** Um mês fechado nunca é reescrito: o bruto dele pode já ter sido apagado. */
  async fecharMeses(meses: readonly EstatisticaMensalDoc[]): Promise<void> {
    await Promise.all(meses.map((mes) => this.executor.query(FECHAR_MES, [mes._id.toHexString(), mes.tenant, mes.mes, emJson(mes.servicos), mes.fechadoEm])))
  }
}
