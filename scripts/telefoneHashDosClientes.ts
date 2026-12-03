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

interface ResultadoDoLote { preenchidos: number; ilegiveis: string[] }

const ILEGIVEL = Symbol('ilegivel')

/** Telefone que não decifra (chave trocada, dado antigo) não derruba o script: o cadastro fica sem índice e é listado no fim. */
function hashDoCadastro(cifrado: string, chave: string | undefined): string | undefined | typeof ILEGIVEL {
  try {
    return hashDoTelefone(decifrar(cifrado, chave), chave)
  } catch {
    return ILEGIVEL
  }
}

async function preencherLote(pool: Pool, lote: SemHash[], chave: string | undefined): Promise<ResultadoDoLote> {
  const lidos = lote.map(({ id, telefone_cifrado: cifrado }) => ({ id, hash: hashDoCadastro(cifrado, chave) }))
  const preenchidos = lidos.flatMap(({ id, hash }) => (typeof hash === 'string' ? [{ id, hash }] : []))
  const ilegiveis = lidos.filter(({ hash }) => hash === ILEGIVEL).map(({ id }) => id)
  if (preenchidos.length === 0) return { preenchidos: 0, ilegiveis }
  const sql = 'UPDATE clientes c SET telefone_hash = v.hash FROM unnest($1::text[], $2::text[]) AS v(id, hash) WHERE c.id = v.id'
  await pool.query(sql, [preenchidos.map((item) => item.id), preenchidos.map((item) => item.hash)])
  return { preenchidos: preenchidos.length, ilegiveis }
}

/** Anda por `id` (keyset), porque cadastro sem telefone (ou ilegível) continua sem valor e um `LIMIT` simples o releria para sempre. */
async function preencherTodos(pool: Pool, chave: string | undefined): Promise<ResultadoDoLote> {
  const total: ResultadoDoLote = { preenchidos: 0, ilegiveis: [] }
  let ultimo = ''
  for (;;) {
    const { rows } = await pool.query<SemHash>('SELECT id, telefone_cifrado FROM clientes WHERE telefone_hash IS NULL AND id > $1 ORDER BY id LIMIT $2', [ultimo, POR_LOTE])
    if (rows.length === 0) return total
    const lote = await preencherLote(pool, rows, chave)
    total.preenchidos += lote.preenchidos
    total.ilegiveis.push(...lote.ilegiveis)
    ultimo = rows[rows.length - 1]?.id ?? ultimo
  }
}

function relatar({ preenchidos, ilegiveis }: ResultadoDoLote): void {
  console.log(preenchidos === 0 ? 'Nada a fazer: nenhum cadastro com telefone sem índice.' : `${preenchidos} cadastro(s) com o índice do telefone preenchido.`)
  if (ilegiveis.length > 0) console.warn(`${ilegiveis.length} cadastro(s) com telefone que não decifra (chave errada ou dado antigo); ficaram sem índice: ${ilegiveis.join(', ')}`)
}

const chave = lerAmbiente(process.env).dataEncryptionKey
comPool((pool) => preencherTodos(pool, chave))
  .then(relatar)
  .catch(terminarComErro)
