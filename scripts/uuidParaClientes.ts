import { randomUUID } from 'node:crypto'
import type { Pool } from 'pg'
import { comPool, terminarComErro } from './banco.ts'

// Uso: npm run clientes:uuid
// Dá um UUID aleatório aos clientes cujo `cliente_id` não é UUID nem `conta-<uuid>` (cadastros antigos ou de teste) e leva
// os agendamentos deles junto. Sem impacto: o navegador só aceita UUID no `x-cliente-id` e a conta Google já é `conta-<uuid>`,
// então ninguém usa esses IDs antigos para entrar. Pode rodar de novo: quem já tem UUID não é tocado.
const ID_VALIDO = '^(conta-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'

interface Sem { tenant: string; cliente_id: string }

async function trocarId(pool: Pool, { tenant, cliente_id: antigo }: Sem): Promise<void> {
  const novo = randomUUID()
  const conexao = await pool.connect()
  try {
    await conexao.query('BEGIN')
    await conexao.query('UPDATE agendamentos SET cliente_id = $3 WHERE tenant = $1 AND cliente_id = $2', [tenant, antigo, novo])
    await conexao.query('UPDATE clientes SET cliente_id = $3 WHERE tenant = $1 AND cliente_id = $2', [tenant, antigo, novo])
    await conexao.query('COMMIT')
  } catch (erro) {
    await conexao.query('ROLLBACK')
    throw erro
  } finally {
    conexao.release()
  }
}

comPool(async (pool) => {
  const { rows } = await pool.query<Sem>('SELECT tenant, cliente_id FROM clientes WHERE cliente_id !~* $1', [ID_VALIDO])
  for (const cliente of rows) await trocarId(pool, cliente)
  return rows.length
})
  .then((total) => console.log(total === 0 ? 'Nada a fazer: todos os clientes já têm UUID.' : `${total} cliente(s) receberam UUID.`))
  .catch(terminarComErro)
