import { criarAdmin } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comRepositorios, terminarComErro } from './banco.ts'

// Uso: npm run admin:criar -- --tenant casa-do-joao --nome "Fulano" --email fulano@gmail.com
// O admin entra com a conta Google desse e-mail; não há senha.
const { tenant, nome, email } = lerOpcoes(['tenant', 'nome', 'email'], ['tenant', 'nome', 'email'])

comRepositorios((repositorios) => criarAdmin(repositorios, { tenant: tenant ?? '', nome: nome ?? '', email: email ?? '' }))
  .then(() => console.log('Admin criado. Ele entra com a conta Google desse e-mail.'))
  .catch(terminarComErro)
