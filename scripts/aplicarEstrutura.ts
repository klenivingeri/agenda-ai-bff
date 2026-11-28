import { bancoDoAmbiente, lerAmbiente } from '../api/_lib/ambiente.ts'
import { aplicarEstrutura } from '../api/_lib/db/estrutura.ts'
import { aplicarEstruturaPostgres } from '../api/_lib/db/estruturaPostgres.ts'
import { comBanco, comPool, terminarComErro } from './banco.ts'

// Uso: npm run db:aplicar. Idempotente: pode rodar a cada mudança de esquema ou índice.
// Com DATABASE_URL aplica o esquema SQL no PostgreSQL; sem ela, os esquemas e índices do Mongo.
const aplicar = bancoDoAmbiente(lerAmbiente(process.env)).tipo === 'postgres' ? comPool(aplicarEstruturaPostgres) : comBanco(aplicarEstrutura)

aplicar.then((nomes) => console.log(`Estrutura aplicada: ${nomes.join(', ')}.`)).catch(terminarComErro)
