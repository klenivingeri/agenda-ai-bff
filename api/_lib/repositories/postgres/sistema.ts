import type { ExecutorDeSql } from '../../db/pool.ts'
import type { DadosDeCobrancaDoSistema, RepositorioSistema } from '../contratos.ts'

interface LinhaDoSistema {
  id: string
  conteudo: { chave?: unknown; adminCentavos?: number; funcionarioCentavos?: number; whatsapp?: unknown }
}

/** Lê as linhas `pix`, `valores` e `eniv` que o painel do dono grava; sem elas, chave e WhatsApp vazios e valores padrão. */
export class PostgresRepositorioSistema implements RepositorioSistema {
  private readonly executor: ExecutorDeSql
  constructor(executor: ExecutorDeSql) {
    this.executor = executor
  }

  async lerCobranca(): Promise<DadosDeCobrancaDoSistema> {
    const { rows } = await this.executor.query<LinhaDoSistema>("SELECT id, conteudo FROM sistema WHERE id IN ('pix', 'valores')")
    const pix = rows.find((linha) => linha.id === 'pix')?.conteudo
    const valores = rows.find((linha) => linha.id === 'valores')?.conteudo
    return {
      chavePix: typeof pix?.chave === 'string' ? pix.chave : '',
      valoresPadrao: { adminCentavos: valores?.adminCentavos, funcionarioCentavos: valores?.funcionarioCentavos },
    }
  }

  async lerWhatsappDoEniv(): Promise<string> {
    const { rows } = await this.executor.query<LinhaDoSistema>("SELECT id, conteudo FROM sistema WHERE id = 'eniv'")
    const whatsapp = rows[0]?.conteudo.whatsapp
    return typeof whatsapp === 'string' ? whatsapp : ''
  }
}
