import { adicionarDominioAoTenant } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comRepositorios, terminarComErro } from './banco.ts'

// Uso: npm run tenant:dominio -- --tenant casa-do-joao --dominio casa.com.br
// Um host abre uma única barbearia (índice único). O domínio também precisa estar em Settings > Domains do projeto na Vercel.
const { tenant, dominio } = lerOpcoes(['tenant', 'dominio'], ['tenant', 'dominio'])

comRepositorios((repositorios) => adicionarDominioAoTenant(repositorios, tenant ?? '', dominio ?? ''))
  .then((host) => console.log(`Domínio ${host} cadastrado em ${tenant}.`))
  .catch(terminarComErro)
