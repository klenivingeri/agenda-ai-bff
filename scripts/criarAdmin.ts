import { criarRepositoriosMongo } from '../api/_lib/repositories/mongo.ts'
import { criarAdmin } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comBanco, terminarComErro } from './banco.ts'

// Uso: ADMIN_SENHA="..." npm run admin:criar -- --tenant casa-do-joao --nome "Fulano" --email fulano@x.com
// A senha vem do ambiente, e não de uma opção, para não ficar no histórico do terminal.
const { tenant, nome, email } = lerOpcoes(['tenant', 'nome', 'email'], ['tenant', 'nome', 'email'])
const senha = process.env.ADMIN_SENHA ?? ''

comBanco((db) => criarAdmin(criarRepositoriosMongo(db), { tenant: tenant ?? '', nome: nome ?? '', email: email ?? '', senha }))
  .then(() => console.log('Admin criado.'))
  .catch(terminarComErro)
