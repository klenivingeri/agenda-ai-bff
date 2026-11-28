import type { Db, Document } from 'mongodb'
import type { Pool } from 'pg'
import { aplicarEstruturaPostgres } from '../api/_lib/db/estruturaPostgres.ts'
import type { AgendamentoDoc, BarbeariaDoc, CategoriaDoc, ClienteDoc, ConfiguracaoDoc, EstatisticaMensalDoc, InscricaoPushDoc, MembroEquipeDoc, ServicoDoc } from '../api/_lib/models/documentos.ts'
import type { Repositorios } from '../api/_lib/repositories/contratos.ts'
import { criarRepositoriosPostgres } from '../api/_lib/repositories/postgres/index.ts'
import { lerOpcoes } from './argumentos.ts'
import { comBanco, comPool, terminarComErro } from './banco.ts'

// Uso: npm run db:migrar            (copia tudo do Mongo para o PostgreSQL; recusa se o PostgreSQL já tem barbearias)
//      npm run db:migrar -- --limpar sim   (esvazia o PostgreSQL antes; só para repetir uma tentativa que falhou no meio)
// Precisa das duas conexões no .env: MONGODB_URI e MONGODB_DB (origem) e DATABASE_URL (destino). O Mongo só é lido, nunca alterado.
// Os ids (ObjectId) são mantidos, então nenhuma referência entre documentos muda.

const TABELAS = ['barbearias', 'configuracoes', 'categorias', 'servicos', 'equipe', 'agendamentos', 'clientes', 'estatisticas_mensais', 'inscricoes_push', 'sistema']

async function todos<Doc extends Document>(db: Db, colecao: string): Promise<Doc[]> {
  return (await db.collection<Doc>(colecao).find({}).toArray()) as unknown as Doc[]
}

async function linhas(pool: Pool, tabela: string): Promise<number> {
  const { rows } = await pool.query<{ total: number }>(`SELECT count(*)::int AS total FROM ${tabela}`)
  return rows[0]?.total ?? 0
}

async function prepararDestino(pool: Pool, limpar: boolean): Promise<void> {
  await aplicarEstruturaPostgres(pool)
  if (limpar) await pool.query(`TRUNCATE ${TABELAS.join(', ')} CASCADE`)
  const existentes = await linhas(pool, 'barbearias')
  if (existentes === 0) return
  throw new Error(`O PostgreSQL já tem ${existentes} barbearia(s) (recebido: tabela barbearias não vazia). Esperado: banco vazio; para refazer uma tentativa que falhou, use --limpar sim.`)
}

async function copiarCadastros(db: Db, destino: Repositorios): Promise<void> {
  for (const barbearia of await todos<BarbeariaDoc>(db, 'barbearias')) await destino.barbearias.criar(barbearia)
  for (const configuracao of await todos<ConfiguracaoDoc>(db, 'configuracoes')) await destino.configuracoes.criar(configuracao)
  for (const categoria of await todos<CategoriaDoc>(db, 'categorias')) await destino.catalogo.salvarCategoria(categoria)
  for (const servico of await todos<ServicoDoc>(db, 'servicos')) await destino.catalogo.salvarServico(servico)
  for (const membro of await todos<MembroEquipeDoc>(db, 'equipe')) await destino.equipe.criar(membro)
  for (const cliente of await todos<ClienteDoc>(db, 'clientes')) await destino.clientes.salvar(cliente)
}

async function copiarHistorico(db: Db, destino: Repositorios): Promise<void> {
  await destino.estatisticas.fecharMeses(await todos<EstatisticaMensalDoc>(db, 'estatisticasMensais'))
  for (const inscricao of await todos<InscricaoPushDoc>(db, 'inscricoesPush')) await destino.inscricoesPush.salvar(inscricao)
}

/** O repositório só cria agendamento por `criarSeLivre`; aqui o `montar` devolve sempre o documento: é cópia, não reserva nova. */
async function copiarAgendamentos(db: Db, destino: Repositorios): Promise<void> {
  for (const agendamento of await todos<AgendamentoDoc>(db, 'agendamentos')) {
    const janela = { de: agendamento.blocos[0]?.inicio ?? agendamento.criadoEm, ate: agendamento.blocos[0]?.fim ?? agendamento.criadoEm }
    const resultado = await destino.agenda.criarSeLivre(agendamento.tenant, janela, () => agendamento)
    if (resultado !== 'CRIADO') throw new Error(`Agendamento ${agendamento.codigo} não foi copiado (recebido: ${resultado}). Esperado: CRIADO.`)
  }
}

/** Valores do sistema inteiro que o painel do dono grava (`_id` 'pix' e 'valores'): o `_id` vira o id da linha e o resto vai em JSONB. */
async function copiarSistema(db: Db, pool: Pool): Promise<void> {
  for (const documento of await todos<Document>(db, 'sistema')) {
    const { _id: id, ...conteudo } = documento
    await pool.query('INSERT INTO sistema (id, conteudo) VALUES ($1, $2::jsonb)', [String(id), JSON.stringify(conteudo)])
  }
}

const PARES: readonly (readonly [string, string])[] = [
  ['barbearias', 'barbearias'], ['configuracoes', 'configuracoes'], ['categorias', 'categorias'], ['servicos', 'servicos'], ['equipe', 'equipe'],
  ['agendamentos', 'agendamentos'], ['clientes', 'clientes'], ['estatisticasMensais', 'estatisticas_mensais'], ['inscricoesPush', 'inscricoes_push'], ['sistema', 'sistema'],
]

/** Confere a contagem de cada coleção com a da tabela. Qualquer diferença é falha: dado faltando não pode passar em silêncio. */
async function conferir(db: Db, pool: Pool): Promise<string[]> {
  const divergencias: string[] = []
  for (const [colecao, tabela] of PARES) {
    const [origem, destino] = [await db.collection(colecao).countDocuments(), await linhas(pool, tabela)]
    console.log(`${colecao.padEnd(22)} Mongo ${String(origem).padStart(7)}  PostgreSQL ${String(destino).padStart(7)}`)
    if (origem !== destino) divergencias.push(`${colecao}: ${origem} no Mongo, ${destino} no PostgreSQL`)
  }
  return divergencias
}

async function migrar(db: Db, pool: Pool, limpar: boolean): Promise<void> {
  await prepararDestino(pool, limpar)
  const destino = criarRepositoriosPostgres(pool)
  await copiarCadastros(db, destino)
  await copiarHistorico(db, destino)
  await copiarAgendamentos(db, destino)
  await copiarSistema(db, pool)
  const divergencias = await conferir(db, pool)
  if (divergencias.length > 0) throw new Error(`Contagens diferentes (recebido: ${divergencias.join('; ')}). Esperado: a mesma quantidade em cada coleção.`)
  console.log('Migração concluída e conferida.')
}

const { limpar } = lerOpcoes(['limpar'], [])

comBanco((db) => comPool((pool) => migrar(db, pool, limpar === 'sim'))).catch(terminarComErro)
