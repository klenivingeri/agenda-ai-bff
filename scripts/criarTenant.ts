import { criarTenant } from '../api/_lib/services/provisionamento.ts'
import { lerOpcoes } from './argumentos.ts'
import { comRepositorios, terminarComErro } from './banco.ts'

// Uso: npm run tenant:criar -- --nome "Casa do João" [--tenant casa-do-joao] [--dominio casa-do-joao.eniv.com.br]
const { nome, tenant, dominio } = lerOpcoes(['nome', 'tenant', 'dominio'], ['nome'])

comRepositorios((repositorios) => criarTenant(repositorios, { nome: nome ?? '', tenant, dominio }))
  .then((id) => console.log(`Barbearia criada. Use em VITE_TENANT_ID: ${id}`))
  .catch(terminarComErro)
