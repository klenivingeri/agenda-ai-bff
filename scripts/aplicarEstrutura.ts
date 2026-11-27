import { aplicarEstrutura } from '../api/_lib/db/estrutura.ts'
import { comBanco, terminarComErro } from './banco.ts'

// Uso: npm run db:aplicar. Idempotente: pode rodar a cada mudança de esquema ou índice.
comBanco(aplicarEstrutura)
  .then((colecoes) => console.log(`Esquemas e índices aplicados: ${colecoes.join(', ')}.`))
  .catch(terminarComErro)
