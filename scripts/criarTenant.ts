import { criarRepositoriosMongo } from '../api/_lib/repositories/mongo.ts'
import { criarTenant } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comBanco, terminarComErro } from './banco.ts'

// Uso: npm run tenant:criar -- --nome "Casa do João" [--tenant casa-do-joao] [--dominio casa-do-joao.vercel.app]
const { nome, tenant, dominio } = lerOpcoes(['nome', 'tenant', 'dominio'], ['nome'])

comBanco((db) => criarTenant(criarRepositoriosMongo(db), { nome: nome ?? '', tenant, dominio }))
  .then((id) => console.log(`Barbearia criada. Use em VITE_TENANT_ID: ${id}`))
  .catch(terminarComErro)
