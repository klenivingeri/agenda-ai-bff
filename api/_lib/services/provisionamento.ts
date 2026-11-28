import { randomUUID } from 'node:crypto'
import { ObjectId } from '../models/objectId.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { cifrar } from './cifra.ts'
import { criarConfiguracaoPadrao } from './configuracaoPadrao.ts'
import { gerarChavesVapid } from './push/chavesVapid.ts'
import { gerarHashDeSenha } from './senha.ts'
import { tenantValido } from './tenant.ts'

const FORMATO_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FORMATO_DOMINIO = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/

export interface NovoTenant {
  nome: string
  /** Opcional: slug em minúsculas (use o nome da pasta em `branding/`). Sem ele, gera um UUID. */
  tenant?: string
  /** Opcional: host que abre a barbearia (ex.: `casa-do-joao.vercel.app`). Outros entram depois, com `adicionarDominioAoTenant`. */
  dominio?: string
}

export interface NovoAdmin {
  tenant: string
  nome: string
  email: string
  senha: string
}

/** Normaliza o e-mail para o login e o índice único não diferirem por caixa ou espaço. */
export function normalizarEmail(email: string): string {
  const normalizado = email.trim().toLowerCase()
  if (FORMATO_EMAIL.test(normalizado)) return normalizado
  throw new Error(`E-mail inválido (recebido: ${JSON.stringify(email)}). Esperado: nome@dominio.com.`)
}

/** Normaliza um host digitado (aceita `https://Casa.com.br/`): minúsculas, sem protocolo, caminho nem porta. */
export function normalizarDominio(dominio: string): string {
  const normalizado = dominio.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '')
  if (FORMATO_DOMINIO.test(normalizado)) return normalizado
  throw new Error(`Domínio inválido (recebido: ${JSON.stringify(dominio)}). Esperado: um host como casa-do-joao.vercel.app ou casa.com.br.`)
}

/** Cria o registro da barbearia e a configuração padrão dela. Devolve o identificador do tenant. */
export async function criarTenant(repositorios: Repositorios, novo: NovoTenant): Promise<string> {
  const tenant = (novo.tenant ?? randomUUID()).toLowerCase()
  if (!tenantValido(tenant)) {
    throw new Error(`Tenant inválido (recebido: ${JSON.stringify(novo.tenant)}). Esperado: slug em minúsculas, números e hífens, até 63 caracteres (ex.: casa-do-joao).`)
  }
  const dominios = novo.dominio ? [normalizarDominio(novo.dominio)] : []
  await repositorios.barbearias.criar({ _id: new ObjectId(), tenant, nome: novo.nome, ativa: true, criadoEm: new Date(), dominios })
  await repositorios.configuracoes.criar(criarConfiguracaoPadrao(tenant, novo.nome))
  return tenant
}

/** Cadastra um host na barbearia e devolve o host normalizado. */
export async function adicionarDominioAoTenant(repositorios: Repositorios, tenant: string, dominio: string): Promise<string> {
  const normalizado = normalizarDominio(dominio)
  if (await repositorios.barbearias.adicionarDominio(tenant, normalizado)) return normalizado
  throw new Error(`Barbearia não encontrada (tenant recebido: ${JSON.stringify(tenant)}). Crie com tenant:criar.`)
}

/**
 * Gera o par VAPID da barbearia e o guarda no banco (a privada cifrada com `chaveDeDados`). Não troca um par existente: a chave
 * pública está nas inscrições de push dos clientes. Devolve `false` se a barbearia já tinha um par.
 */
export async function gerarChavesVapidDoTenant(repositorios: Repositorios, tenant: string, chaveDeDados: string | undefined): Promise<boolean> {
  const { publica, privada } = gerarChavesVapid()
  return repositorios.barbearias.gravarChavesVapidSeAusentes(tenant, publica, cifrar(privada, chaveDeDados))
}

/** Cria o primeiro admin de uma barbearia. Ele não atende (não aparece como barbeiro) e já pode confirmar contato e receber avisos. */
export async function criarAdmin(repositorios: Repositorios, novo: NovoAdmin): Promise<void> {
  const email = normalizarEmail(novo.email)
  if (!(await repositorios.barbearias.buscarAtiva(novo.tenant))) {
    throw new Error(`Barbearia não encontrada (tenant recebido: ${JSON.stringify(novo.tenant)}). Crie com tenant:criar.`)
  }
  await repositorios.equipe.criar({
    _id: new ObjectId(),
    tenant: novo.tenant,
    nome: novo.nome,
    email,
    senhaHash: await gerarHashDeSenha(novo.senha),
    papel: 'ADMIN',
    ativo: true,
    atende: false,
    horarios: [],
    folgas: [],
    permissoes: { recebeAvisos: true, confirmaContato: true },
    criadoEm: new Date(),
  })
}
