import type { ExecutorDeSql } from '../../db/pool.ts'
import type { ConfiguracaoDoc } from '../../models/documentos.ts'
import type { RepositorioConfiguracoes } from '../contratos.ts'
import { configuracaoDeLinha, conteudoDaConfiguracao, type LinhaConfiguracao } from './mapeadores.ts'

export class PostgresRepositorioConfiguracoes implements RepositorioConfiguracoes {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async buscar(tenant: string): Promise<ConfiguracaoDoc | null> {
    const { rows } = await this.executor.query<LinhaConfiguracao>('SELECT * FROM configuracoes WHERE tenant = $1', [tenant])
    return rows[0] ? configuracaoDeLinha(rows[0]) : null
  }

  async criar(configuracao: ConfiguracaoDoc): Promise<void> {
    const valores = [configuracao._id.toHexString(), configuracao.tenant, conteudoDaConfiguracao(configuracao)]
    await this.executor.query('INSERT INTO configuracoes (id, tenant, conteudo) VALUES ($1, $2, $3::jsonb)', valores)
  }

  /** Substitui pelo id, dentro do tenant: o `tenant` no filtro impede mexer na configuração de outra barbearia. */
  async salvar(configuracao: ConfiguracaoDoc): Promise<void> {
    const valores = [configuracao.tenant, configuracao._id.toHexString(), conteudoDaConfiguracao(configuracao)]
    await this.executor.query('UPDATE configuracoes SET conteudo = $3::jsonb WHERE tenant = $1 AND id = $2', valores)
  }
}
