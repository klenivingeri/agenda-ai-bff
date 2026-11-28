import { adicionarDominioAoTenant } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comRepositorios, terminarComErro } from './banco.ts'

// Uso: npm run tenant:dominio -- --tenant casa-do-joao --dominio casa.com.br
// Um host abre uma única barbearia (índice único). O DNS do domínio precisa apontar para o IP da VM (para `*.eniv.com.br` já vale o registro curinga); o Caddy emite o certificado no primeiro acesso.
const { tenant, dominio } = lerOpcoes(['tenant', 'dominio'], ['tenant', 'dominio'])

comRepositorios((repositorios) => adicionarDominioAoTenant(repositorios, tenant ?? '', dominio ?? ''))
  .then((host) => console.log(`Domínio ${host} cadastrado em ${tenant}.`))
  .catch(terminarComErro)
