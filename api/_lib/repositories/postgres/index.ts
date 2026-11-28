import type { Pool } from 'pg'
import type { Repositorios } from '../contratos.ts'
import { PostgresRepositorioAgenda } from './agenda.ts'
import { PostgresRepositorioBarbearias } from './barbearias.ts'
import { PostgresRepositorioCatalogo } from './catalogo.ts'
import { PostgresRepositorioClientes } from './clientes.ts'
import { PostgresRepositorioConfiguracoes } from './configuracoes.ts'
import { PostgresRepositorioEquipe } from './equipe.ts'
import { PostgresRepositorioEstatisticas } from './estatisticas.ts'
import { PostgresRepositorioInscricoesPush } from './inscricoesPush.ts'
import { PostgresRepositorioSistema } from './sistema.ts'

/** Toda consulta passa por aqui e filtra por `tenant` (GUIDELINES.md, 6). Exemplo: `criarRepositoriosPostgres(criarPool(url))`. */
export function criarRepositoriosPostgres(pool: Pool): Repositorios {
  return {
    barbearias: new PostgresRepositorioBarbearias(pool),
    configuracoes: new PostgresRepositorioConfiguracoes(pool),
    catalogo: new PostgresRepositorioCatalogo(pool),
    equipe: new PostgresRepositorioEquipe(pool),
    agenda: new PostgresRepositorioAgenda(pool),
    clientes: new PostgresRepositorioClientes(pool),
    estatisticas: new PostgresRepositorioEstatisticas(pool),
    inscricoesPush: new PostgresRepositorioInscricoesPush(pool),
    sistema: new PostgresRepositorioSistema(pool),
  }
}
