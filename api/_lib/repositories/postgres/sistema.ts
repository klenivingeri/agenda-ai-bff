import type { ExecutorDeSql } from '../../db/pool.ts'
import type { DadosDeCobrancaDoSistema, RepositorioSistema } from '../contratos.ts'

interface LinhaDoSistema {
  id: string
  conteudo: { adminCentavos?: number; funcionarioCentavos?: number; ilimitadoCentavos?: number; whatsapp?: unknown }
}

/** Lê as linhas `valores` e `eniv` que o painel do dono grava; sem elas, valores padrão e WhatsApp vazio. */
export class PostgresRepositorioSistema implements RepositorioSistema {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async lerCobranca(): Promise<DadosDeCobrancaDoSistema> {
    const { rows } = await this.executor.query<LinhaDoSistema>("SELECT id, conteudo FROM sistema WHERE id IN ('valores')")
    const valores = rows.find((linha) => linha.id === 'valores')?.conteudo
    return { valoresPadrao: { adminCentavos: valores?.adminCentavos, funcionarioCentavos: valores?.funcionarioCentavos, ilimitadoCentavos: valores?.ilimitadoCentavos } }
  }

  async lerWhatsappDoEniv(): Promise<string> {
    const { rows } = await this.executor.query<LinhaDoSistema>("SELECT id, conteudo FROM sistema WHERE id = 'eniv'")
    const whatsapp = rows[0]?.conteudo.whatsapp
    return typeof whatsapp === 'string' ? whatsapp : ''
  }
}
