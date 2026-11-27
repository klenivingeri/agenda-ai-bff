import { FUNCIONARIOS_DO_PLANO_PADRAO, MAXIMO_DE_FUNCIONARIOS, MESES_POR_PERIODO, VALORES_PADRAO, mensalidadeEmCentavos, type ValoresDaAssinatura } from '../../../shared/assinatura.ts'
import type { AssinaturaDoPainelDto, AssinaturaDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { AssinaturaDoc, MembroEquipeDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'

/** Funcionário é quem não é admin: o admin vem na mensalidade base e não ocupa vaga. */
const ocupaVaga = (papel: MembroEquipeDoc['papel'], ativo: boolean): boolean => ativo && papel !== 'ADMIN'

const contarFuncionariosAtivos = (equipe: readonly MembroEquipeDoc[]): number => equipe.filter((membro) => ocupaVaga(membro.papel, membro.ativo)).length

/** O valor próprio da barbearia vence o do sistema, que vence o padrão de fábrica; cada campo é resolvido sozinho. */
function resolverValores(assinatura: AssinaturaDoc, padraoDoSistema: Partial<ValoresDaAssinatura>): ValoresDaAssinatura {
  return { ...VALORES_PADRAO, ...semIndefinidos(padraoDoSistema), ...semIndefinidos(assinatura.valores ?? {}) }
}

function semIndefinidos(valores: Partial<ValoresDaAssinatura>): Partial<ValoresDaAssinatura> {
  return Object.fromEntries(Object.entries(valores).filter(([, valor]) => typeof valor === 'number'))
}

function montarAssinatura(assinatura: AssinaturaDoc, padraoDoSistema: Partial<ValoresDaAssinatura>, funcionariosAtivos: number): AssinaturaDto {
  const valores = resolverValores(assinatura, padraoDoSistema)
  const funcionariosPermitidos = assinatura.funcionariosPermitidos ?? null
  const mensalidadeCentavos = mensalidadeEmCentavos(funcionariosPermitidos ?? funcionariosAtivos, valores)
  return {
    periodo: assinatura.periodo,
    inicio: assinatura.inicio.toISOString(),
    validaAte: assinatura.validaAte.toISOString(),
    valores,
    funcionariosPermitidos,
    funcionariosAtivos,
    mensalidadeCentavos,
    totalDoPeriodoCentavos: mensalidadeCentavos * MESES_POR_PERIODO[assinatura.periodo],
  }
}

/** Dados da página Assinatura: o que a barbearia paga, até quando vale, quantas vagas tem e a chave Pix para pagar. */
export async function buscarAssinaturaDoPainel(repositorios: Repositorios, tenant: string): Promise<AssinaturaDoPainelDto> {
  const [barbearia, equipe, cobranca] = await Promise.all([repositorios.barbearias.buscarAtiva(tenant), repositorios.equipe.listar(tenant), repositorios.sistema.lerCobranca()])
  const funcionariosAtivos = contarFuncionariosAtivos(equipe)
  const assinatura = barbearia?.assinatura ? montarAssinatura(barbearia.assinatura, cobranca.valoresPadrao, funcionariosAtivos) : null
  return { assinatura, usuariosEmUso: funcionariosAtivos + 1, planoSolicitado: barbearia?.solicitacaoDePlano?.funcionarios ?? null, chavePix: cobranca.chavePix }
}

/**
 * Registra o pedido de troca de plano; quem muda o plano é o dono do sistema. Vale qualquer plano diferente do atual (sem assinatura, o atual é o Simples).
 * Para descer, os funcionários ativos têm de ser exatamente os do plano pedido (Profissional para Equipe: 1 ativo): ninguém é desativado pela troca, então o admin ajusta a equipe antes de pedir.
 */
export async function solicitarPlanoDoPainel(repositorios: Repositorios, tenant: string, funcionarios: unknown): Promise<void> {
  const atual = (await repositorios.barbearias.buscarAtiva(tenant))?.assinatura?.funcionariosPermitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO
  const valido = typeof funcionarios === 'number' && Number.isInteger(funcionarios) && funcionarios !== atual && funcionarios >= 0 && funcionarios <= MAXIMO_DE_FUNCIONARIOS
  if (!valido) throw new ErroHttp(400, 'PLANO_INVALIDO', `Plano ${JSON.stringify(funcionarios)} inválido. Esperado: inteiro de 0 a ${MAXIMO_DE_FUNCIONARIOS} (funcionários liberados), diferente do plano atual (${atual}).`)
  const ativos = contarFuncionariosAtivos(await repositorios.equipe.listar(tenant))
  if (funcionarios < atual && ativos !== funcionarios) throw new ErroHttp(409, 'FUNCIONARIOS_ATIVOS_DIFERENTES', `Para descer para o plano de ${funcionarios} funcionário(s) é preciso ter exatamente ${funcionarios} ativo(s), e há ${ativos}. Ajuste a equipe antes de pedir.`)
  if (!(await repositorios.barbearias.solicitarPlano(tenant, funcionarios, new Date()))) throw new ErroHttp(404, 'BARBEARIA_NAO_ENCONTRADA', `Barbearia ${JSON.stringify(tenant)} não encontrada.`)
}

/** Desfaz o pedido em andamento (e, com ele, a trava de ativação de um pedido de descida). Sem pedido não há o que desfazer: segue sem erro. */
export async function cancelarSolicitacaoDoPainel(repositorios: Repositorios, tenant: string): Promise<void> {
  if (!(await repositorios.barbearias.cancelarSolicitacaoDePlano(tenant))) throw new ErroHttp(404, 'BARBEARIA_NAO_ENCONTRADA', `Barbearia ${JSON.stringify(tenant)} não encontrada.`)
}

/**
 * Trava a criação ou ativação de um funcionário além das vagas da assinatura (409), e toda ativação enquanto houver pedido para descer de plano.
 * Quem já ocupava vaga (`antes`) não conta de novo, então editar nome ou horário nunca é barrado. Sem `funcionariosPermitidos` (registros antigos) não há trava de vagas.
 */
export async function exigirVagaDeFuncionario(repositorios: Repositorios, tenant: string, depois: Pick<MembroEquipeDoc, 'papel' | 'ativo'>, antes?: MembroEquipeDoc): Promise<void> {
  if (!ocupaVaga(depois.papel, depois.ativo)) return
  if (antes && ocupaVaga(antes.papel, antes.ativo)) return
  const barbearia = await repositorios.barbearias.buscarAtiva(tenant)
  const permitidos = barbearia?.assinatura?.funcionariosPermitidos
  const pedido = barbearia?.solicitacaoDePlano?.funcionarios
  if (pedido !== undefined && pedido < (permitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO)) throw new ErroHttp(409, 'PLANO_EM_REDUCAO', `Há um pedido para reduzir o plano para ${pedido} funcionário(s). Cancele o pedido na página Assinatura para ativar mais alguém.`)
  if (permitidos === undefined) return
  const ativos = contarFuncionariosAtivos(await repositorios.equipe.listar(tenant))
  if (ativos < permitidos) return
  throw new ErroHttp(409, 'LIMITE_DE_FUNCIONARIOS', `A assinatura libera ${permitidos} funcionário(s) e já há ${ativos} ativo(s). Peça ao suporte para liberar mais vagas ou desative alguém.`)
}
