import { randomUUID } from 'node:crypto'
import { ObjectId } from '../../models/objectId.ts'
import type { Pool } from 'pg'
import { aplicarEstruturaPostgres } from '../../db/estruturaPostgres.ts'
import { criarPool } from '../../db/pool.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../contratos.ts'
import { criarRepositoriosPostgres } from './index.ts'

/**
 * Apoio dos testes de integração com um PostgreSQL de verdade. Sem `TEST_DATABASE_URL` os testes são pulados (o `npm test`
 * normal não depende de banco). Suba um descartável com:
 * `docker run --rm -e POSTGRES_PASSWORD=teste -p 5433:5432 postgres:15` e use
 * `TEST_DATABASE_URL=postgres://postgres:teste@localhost:5433/postgres`.
 */
export const URL_DE_TESTE = process.env.TEST_DATABASE_URL

/**
 * Prefixo único por arquivo de teste (cada arquivo carrega este módulo uma vez, em seu próprio processo). O Vitest roda os
 * arquivos em paralelo: com um prefixo comum, o `fecharBancoDeTeste` de um apagaria os dados do outro no meio do teste.
 */
const PREFIXO_DO_TENANT = `teste-integracao-${randomUUID().slice(0, 8)}-`

/** Tenant novo a cada teste: os testes não se enxergam e podem rodar em qualquer ordem. */
export const novoTenant = (): string => `${PREFIXO_DO_TENANT}${randomUUID().slice(0, 8)}`

export interface BancoDeTeste {
  pool: Pool
  repositorios: Repositorios
}

export async function abrirBancoDeTeste(): Promise<BancoDeTeste> {
  const pool = criarPool(URL_DE_TESTE ?? '')
  await aplicarEstruturaPostgres(pool)
  return { pool, repositorios: criarRepositoriosPostgres(pool) }
}

const TABELAS_POR_TENANT = ['configuracoes', 'categorias', 'servicos', 'equipe', 'agendamentos', 'clientes', 'estatisticas_mensais', 'inscricoes_push', 'barbearias']

/** Apaga só o que os testes criaram (pelo prefixo do tenant) e fecha o pool. As linhas de `barbearia_dominios` saem em cascata. */
export async function fecharBancoDeTeste({ pool }: BancoDeTeste): Promise<void> {
  for (const tabela of TABELAS_POR_TENANT) await pool.query(`DELETE FROM ${tabela} WHERE tenant LIKE $1`, [`${PREFIXO_DO_TENANT}%`])
  await pool.end()
}

export function membroDeTeste(tenant: string, extra: Partial<MembroEquipeDoc> = {}): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant, nome: 'João', email: `${randomUUID().slice(0, 6)}@x.com`, senhaHash: 'hash', papel: 'BARBER', ativo: true, atende: true,
    horarios: [{ diaSemana: 1, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }],
    folgas: [{ data: '2026-12-25', motivo: 'Natal' }], permissoes: { recebeAvisos: false, confirmaContato: false }, criadoEm: new Date('2026-01-01T10:00:00Z'), ...extra,
  }
}

interface OpcoesDoAgendamento {
  codigo: string
  inicio: string
  fim: string
  barbeiroId?: ObjectId | null
  status?: AgendamentoDoc['status']
  clienteId?: string
  criadoEm?: Date
}

export function agendamentoDeTeste(tenant: string, opcoes: OpcoesDoAgendamento): AgendamentoDoc {
  const barbeiroId = opcoes.barbeiroId === undefined ? new ObjectId() : opcoes.barbeiroId
  const servicos = [{ servicoId: new ObjectId(), nome: 'Cabelo', preco: 40, duracaoMin: 30, respostas: [{ pergunta: 'Tipo', opcao: 'Social' }] }]
  return {
    _id: new ObjectId(), tenant, codigo: opcoes.codigo, clienteId: opcoes.clienteId ?? 'cliente-1', status: opcoes.status ?? 'CONFIRMED',
    blocos: [{ pessoa: 'Eu', barbeiroId, inicio: new Date(opcoes.inicio), fim: new Date(opcoes.fim), servicos }],
    duracaoMin: 30, preco: 40, criadoEm: opcoes.criadoEm ?? new Date('2026-11-20T10:00:00Z'),
  }
}
