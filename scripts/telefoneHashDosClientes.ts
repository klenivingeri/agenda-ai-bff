import type { Pool } from 'pg'
import { lerAmbiente } from '../api/_lib/ambiente.ts'
import { decifrar, hashDoTelefone } from '../api/_lib/services/cifra.ts'
import { comPool, terminarComErro } from './banco.ts'

// Uso: npm run clientes:telefone-hash
// Preenche `clientes.telefone_hash` (índice cego do telefone) dos cadastros que ainda não têm. Sem isso o sistema funciona, só
// que esses cadastros entram como candidatos em toda busca por telefone. Pode rodar de novo: quem já tem o valor não é tocado,
// e cadastro sem telefone (conta Google que nunca informou) continua sem valor.
const POR_LOTE = 500

interface SemHash { id: string; telefone_cifrado: string }

async function preencherLote(pool: Pool, lote: SemHash[], chave: string | undefined): Promise<number> {
  const preenchidos = lote.flatMap(({ id, telefone_cifrado: cifrado }) => {
    const hash = hashDoTelefone(decifrar(cifrado, chave), chave)
    return hash ? [{ id, hash }] : []
  })
  if (preenchidos.length === 0) return 0
  const sql = 'UPDATE clientes c SET telefone_hash = v.hash FROM unnest($1::text[], $2::text[]) AS v(id, hash) WHERE c.id = v.id'
  await pool.query(sql, [preenchidos.map((item) => item.id), preenchidos.map((item) => item.hash)])
  return preenchidos.length
}

/** Anda por `id` (keyset), porque cadastro sem telefone continua sem valor e um `LIMIT` simples o releria para sempre. */
async function preencherTodos(pool: Pool, chave: string | undefined): Promise<number> {
  let total = 0
  let ultimo = ''
  for (;;) {
    const { rows } = await pool.query<SemHash>('SELECT id, telefone_cifrado FROM clientes WHERE telefone_hash IS NULL AND id > $1 ORDER BY id LIMIT $2', [ultimo, POR_LOTE])
    if (rows.length === 0) return total
    total += await preencherLote(pool, rows, chave)
    ultimo = rows[rows.length - 1]?.id ?? ultimo
  }
}

const chave = lerAmbiente(process.env).dataEncryptionKey
comPool((pool) => preencherTodos(pool, chave))
  .then((total) => console.log(total === 0 ? 'Nada a fazer: nenhum cadastro com telefone sem índice.' : `${total} cadastro(s) com o índice do telefone preenchido.`))
  .catch(terminarComErro)
