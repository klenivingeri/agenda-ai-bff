import type { ObjectId } from '../../models/objectId.ts'
import type { Pool } from 'pg'
import { STATUS_QUE_OCUPAM_AGENDA, type StatusAgendamento } from '../../../../shared/contracts.ts'
import { foiChaveDuplicada, type ExecutorDeSql } from '../../db/pool.ts'
import type { AgendamentoDoc } from '../../models/documentos.ts'
import type { JanelaDaAgenda, Ocupacao, RepositorioAgenda, ResultadoDaCriacao } from '../contratos.ts'
import { ocupacoesDosAgendamentos } from '../ocupacoes.ts'
import { emTransacao, linhasAfetadas } from './apoio.ts'
import { agendamentoDeLinha, emJson, periodoDosBlocos, type LinhaAgendamento } from './mapeadores.ts'

const RESTRICAO_DO_CODIGO = 'agendamentos_codigo_unico'

const INSERIR_AGENDAMENTO = `
  INSERT INTO agendamentos (id, tenant, codigo, cliente_id, status, duracao_min, preco, criado_em, inicio, fim, blocos, bloqueio)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)`

/**
 * Pré-filtro por período feito no banco (superconjunto): `inicio` e `fim` cobrem todos os blocos. O corte exato, bloco a bloco,
 * é feito no código, igual ao fake dos testes, para as duas implementações concordarem mesmo se os blocos tiverem folga entre si.
 */
const AGENDAMENTOS_NO_PERIODO = 'tenant = $1 AND inicio < $3 AND fim > $2'

const STATUS_ATIVOS = [...STATUS_QUE_OCUPAM_AGENDA]

async function inserirAgendamento(executor: ExecutorDeSql, agendamento: AgendamentoDoc): Promise<void> {
  const { inicio, fim } = periodoDosBlocos(agendamento)
  const a = agendamento
  await executor.query(INSERIR_AGENDAMENTO, [a._id.toHexString(), a.tenant, a.codigo, a.clienteId, a.status, a.duracaoMin, a.preco, a.criadoEm, inicio, fim, emJson(a.blocos), a.bloqueio === true])
}

async function listarAtivosNaJanela(executor: ExecutorDeSql, tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
  const sql = `SELECT * FROM agendamentos WHERE ${AGENDAMENTOS_NO_PERIODO} AND status = ANY($4::text[])`
  const { rows } = await executor.query<LinhaAgendamento>(sql, [tenant, de, ate, STATUS_ATIVOS])
  return rows.map(agendamentoDeLinha)
}

/**
 * A trava de aviso (advisory lock) do tenant faz as reservas do mesmo tenant esperarem uma pela outra: a segunda só lê a agenda
 * depois que a primeira confirmou, e já enxerga o agendamento dela. Vale até o fim da transação. Tenants diferentes não se bloqueiam
 * (e, se dois hashes colidirem, só esperam à toa, sem erro).
 */
async function reservarSeLivre(
  conexao: ExecutorDeSql,
  tenant: string,
  janela: JanelaDaAgenda,
  montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null,
): Promise<ResultadoDaCriacao> {
  await conexao.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [tenant])
  const atuais = await listarAtivosNaJanela(conexao, tenant, janela.de, janela.ate)
  const novo = montar(ocupacoesDosAgendamentos(atuais, janela.de, janela.ate))
  if (!novo) return 'OCUPADO'
  await inserirAgendamento(conexao, novo)
  return 'CRIADO'
}

const ATUALIZAR_AGENDAMENTO = 'UPDATE agendamentos SET duracao_min = $3, preco = $4, inicio = $5, fim = $6, blocos = $7::jsonb WHERE tenant = $1 AND id = $2'

/** Como `reservarSeLivre`, mas troca o agendamento existente: as ocupações que `montar` vê não incluem o próprio. */
async function trocarSeLivre(conexao: ExecutorDeSql, tenant: string, id: ObjectId, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<'ATUALIZADO' | 'OCUPADO'> {
  await conexao.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [tenant])
  const dosOutros = (await listarAtivosNaJanela(conexao, tenant, janela.de, janela.ate)).filter((item) => !item._id.equals(id))
  const novo = montar(ocupacoesDosAgendamentos(dosOutros, janela.de, janela.ate))
  if (!novo) return 'OCUPADO'
  const { inicio, fim } = periodoDosBlocos(novo)
  await conexao.query(ATUALIZAR_AGENDAMENTO, [tenant, id.toHexString(), novo.duracaoMin, novo.preco, inicio, fim, emJson(novo.blocos)])
  return 'ATUALIZADO'
}

export class PostgresRepositorioAgenda implements RepositorioAgenda {
  private readonly pool: Pool
  constructor(pool: Pool) {
    this.pool = pool
  }

  async listarOcupacoes(tenant: string, de: Date, ate: Date): Promise<Ocupacao[]> {
    return ocupacoesDosAgendamentos(await listarAtivosNaJanela(this.pool, tenant, de, ate), de, ate)
  }

  /** Código curto repetido (restrição única do tenant) vira `CODIGO_REPETIDO`: o service sorteia outro e tenta de novo. */
  async criarSeLivre(tenant: string, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<ResultadoDaCriacao> {
    try {
      return await emTransacao(this.pool, (conexao) => reservarSeLivre(conexao, tenant, janela, montar))
    } catch (erro) {
      if (foiChaveDuplicada(erro, RESTRICAO_DO_CODIGO)) return 'CODIGO_REPETIDO'
      throw erro
    }
  }

  async substituirSeLivre(tenant: string, id: ObjectId, janela: JanelaDaAgenda, montar: (ocupacoes: Ocupacao[]) => AgendamentoDoc | null): Promise<'ATUALIZADO' | 'OCUPADO'> {
    return emTransacao(this.pool, (conexao) => trocarSeLivre(conexao, tenant, id, janela, montar))
  }

  async buscarPorCodigo(tenant: string, codigo: string): Promise<AgendamentoDoc | null> {
    const { rows } = await this.pool.query<LinhaAgendamento>('SELECT * FROM agendamentos WHERE tenant = $1 AND codigo = $2', [tenant, codigo])
    return rows[0] ? agendamentoDeLinha(rows[0]) : null
  }

  async listarNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
    const { rows } = await this.pool.query<LinhaAgendamento>(`SELECT * FROM agendamentos WHERE ${AGENDAMENTOS_NO_PERIODO} ORDER BY inicio, id`, [tenant, de, ate])
    return rows.map(agendamentoDeLinha).filter((agendamento) => agendamento.blocos.some((bloco) => bloco.inicio < ate && bloco.fim > de))
  }

  async listarConcluidosNoPeriodo(tenant: string, de: Date, ate: Date): Promise<AgendamentoDoc[]> {
    const { rows } = await this.pool.query<LinhaAgendamento>(`SELECT * FROM agendamentos WHERE ${AGENDAMENTOS_NO_PERIODO} AND status = 'COMPLETED' ORDER BY inicio, id`, [tenant, de, ate])
    return rows.map(agendamentoDeLinha).filter((agendamento) => agendamento.blocos.some((bloco) => bloco.inicio < ate && bloco.fim > de))
  }

  async listarInicioDasPendencias(tenant: string, aPartirDe: Date): Promise<Date[]> {
    const { rows } = await this.pool.query<{ inicio: Date }>("SELECT inicio FROM agendamentos WHERE tenant = $1 AND status = 'PENDING_APPROVAL' AND fim > $2", [tenant, aPartirDe])
    return rows.map((linha) => linha.inicio)
  }

  async listarDoCliente(tenant: string, clienteId: string): Promise<AgendamentoDoc[]> {
    const { rows } = await this.pool.query<LinhaAgendamento>('SELECT * FROM agendamentos WHERE tenant = $1 AND cliente_id = $2 ORDER BY criado_em DESC', [tenant, clienteId])
    return rows.map(agendamentoDeLinha)
  }

  async listarDoClienteDesde(tenant: string, clienteId: string, desde: Date): Promise<AgendamentoDoc[]> {
    const { rows } = await this.pool.query<LinhaAgendamento>('SELECT * FROM agendamentos WHERE tenant = $1 AND cliente_id = $2 AND inicio >= $3 ORDER BY inicio DESC', [tenant, clienteId, desde])
    return rows.map(agendamentoDeLinha)
  }

  async contarDoClientePorStatus(tenant: string, clienteId: string): Promise<Partial<Record<StatusAgendamento, number>>> {
    const { rows } = await this.pool.query<{ status: StatusAgendamento; total: number }>('SELECT status, count(*)::int AS total FROM agendamentos WHERE tenant = $1 AND cliente_id = $2 GROUP BY status', [tenant, clienteId])
    return Object.fromEntries(rows.map((linha) => [linha.status, linha.total]))
  }

  /** O `status = ANY(de)` no filtro evita sobrescrever uma mudança concorrente: só troca se o status ainda é um dos esperados. */
  async atualizarStatus(tenant: string, id: ObjectId, de: readonly StatusAgendamento[], para: StatusAgendamento): Promise<boolean> {
    const sql = 'UPDATE agendamentos SET status = $4 WHERE tenant = $1 AND id = $2 AND status = ANY($3::text[])'
    return linhasAfetadas(await this.pool.query(sql, [tenant, id.toHexString(), de, para])) > 0
  }

  /** Só apaga bloqueio (`bloqueio` verdadeiro): atendimento de cliente nunca some por aqui. */
  async removerBloqueio(tenant: string, id: ObjectId): Promise<boolean> {
    return linhasAfetadas(await this.pool.query('DELETE FROM agendamentos WHERE tenant = $1 AND id = $2 AND bloqueio', [tenant, id.toHexString()])) > 0
  }

  async contarAtivosDoCliente(tenant: string, clienteId: string, aPartirDe: Date): Promise<number> {
    const sql = 'SELECT count(*)::int AS total FROM agendamentos WHERE tenant = $1 AND cliente_id = $2 AND status = ANY($3::text[]) AND fim > $4'
    const { rows } = await this.pool.query<{ total: number }>(sql, [tenant, clienteId, STATUS_ATIVOS, aPartirDe])
    return rows[0]?.total ?? 0
  }

  async transferirDoCliente(tenant: string, de: string, para: string): Promise<void> {
    await this.pool.query('UPDATE agendamentos SET cliente_id = $3 WHERE tenant = $1 AND cliente_id = $2', [tenant, de, para])
  }
}
