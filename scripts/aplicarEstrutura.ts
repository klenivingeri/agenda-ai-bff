import { aplicarEstruturaPostgres } from '../api/_lib/db/estruturaPostgres.ts'
import { comPool, terminarComErro } from './banco.ts'

// Uso: npm run db:aplicar. Idempotente: pode rodar a cada mudança de esquema.
// Aplica `api/_lib/db/esquema.sql` no PostgreSQL de `DATABASE_URL`.
comPool(aplicarEstruturaPostgres)
  .then((nomes) => console.log(`Estrutura aplicada: ${nomes.join(', ')}.`))
  .catch(terminarComErro)
