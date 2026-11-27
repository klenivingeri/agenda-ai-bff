import { ErroHttp } from '../http/ErroHttp.ts'
import type { ConfiguracaoDoc } from '../models/documentos.ts'
import type { RepositorioConfiguracoes } from '../repositories/contratos.ts'
import type { ConfiguracaoValidada } from './validacaoConfiguracao.ts'

/** A configuração nasce com o tenant (script tenant:criar); sem ela não há o que editar. */
export async function buscarConfiguracaoDoTenant(configuracoes: RepositorioConfiguracoes, tenant: string): Promise<ConfiguracaoDoc> {
  const atual = await configuracoes.buscar(tenant)
  if (atual) return atual
  throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem configuração. Rode o script tenant:criar.`)
}

/** Troca todos os campos editáveis de uma vez e preserva `_id`, `tenant` e o fuso horário. */
export async function atualizarConfiguracao(configuracoes: RepositorioConfiguracoes, tenant: string, pedido: ConfiguracaoValidada): Promise<ConfiguracaoDoc> {
  const atual = await buscarConfiguracaoDoTenant(configuracoes, tenant)
  const nova: ConfiguracaoDoc = { ...atual, ...pedido }
  await configuracoes.salvar(nova)
  return nova
}
