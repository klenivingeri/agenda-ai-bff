import { PLANOS_DA_ASSINATURA, VALORES_PADRAO, mensalidadeEmCentavos, type ValoresDaAssinatura } from '../../../shared/assinatura.ts'
import type { AssinaturaDoPainelDto, AssinaturaDto, PlanoParaAssinarDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { AssinaturaDoc, MembroEquipeDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'

/** Funcionário é quem não é admin: o admin vem na mensalidade base e não ocupa vaga. */
const ocupaVaga = (papel: MembroEquipeDoc['papel'], ativo: boolean): boolean => ativo && papel !== 'ADMIN'

export const contarFuncionariosAtivos = (equipe: readonly MembroEquipeDoc[]): number => equipe.filter((membro) => ocupaVaga(membro.papel, membro.ativo)).length

/** Valores do sistema (o que o dono definiu) sobre o padrão de fábrica; cada campo é resolvido sozinho. É o que a assinatura do Mercado Pago cobra. */
export function resolverValores(padraoDoSistema: Partial<ValoresDaAssinatura>): ValoresDaAssinatura {
  const definidos = Object.entries(padraoDoSistema).filter(([, valor]) => typeof valor === 'number')
  return { ...VALORES_PADRAO, ...Object.fromEntries(definidos) }
}

function montarAssinatura(assinatura: AssinaturaDoc, valores: ValoresDaAssinatura, funcionariosAtivos: number): AssinaturaDto {
  const funcionariosPermitidos = assinatura.funcionariosPermitidos ?? null
  return {
    periodo: assinatura.periodo,
    inicio: assinatura.inicio.toISOString(),
    validaAte: assinatura.validaAte.toISOString(),
    funcionariosPermitidos,
    funcionariosAtivos,
    mensalidadeCentavos: mensalidadeEmCentavos(funcionariosPermitidos ?? funcionariosAtivos, valores),
    renovacaoAutomatica: assinatura.mercadoPago?.status === 'authorized',
  }
}

/** Todos os planos com o valor mensal. */
function montarPlanos(valores: ValoresDaAssinatura): PlanoParaAssinarDto[] {
  return PLANOS_DA_ASSINATURA.map(({ funcionarios, nome }) => ({
    funcionarios,
    nome,
    mensalidadeCentavos: mensalidadeEmCentavos(funcionarios, valores),
  }))
}

/** Dados da página Assinatura: o plano atual, até quando vale, quantas vagas tem e os planos para assinar no Mercado Pago. */
export async function buscarAssinaturaDoPainel(repositorios: Repositorios, tenant: string): Promise<AssinaturaDoPainelDto> {
  const [barbearia, equipe, cobranca] = await Promise.all([repositorios.barbearias.buscarAtiva(tenant), repositorios.equipe.listar(tenant), repositorios.sistema.lerCobranca()])
  const funcionariosAtivos = contarFuncionariosAtivos(equipe)
  const valores = resolverValores(cobranca.valoresPadrao)
  const assinatura = barbearia?.assinatura ? montarAssinatura(barbearia.assinatura, valores, funcionariosAtivos) : null
  return { assinatura, usuariosEmUso: funcionariosAtivos + 1, planos: montarPlanos(valores) }
}

/**
 * Trava a criação ou ativação de um funcionário além das vagas da assinatura (409).
 * Quem já ocupava vaga (`antes`) não conta de novo, então editar nome ou horário nunca é barrado. Sem `funcionariosPermitidos` (registros antigos) não há trava de vagas.
 */
export async function exigirVagaDeFuncionario(repositorios: Repositorios, tenant: string, depois: Pick<MembroEquipeDoc, 'papel' | 'ativo'>, antes?: MembroEquipeDoc): Promise<void> {
  if (!ocupaVaga(depois.papel, depois.ativo)) return
  if (antes && ocupaVaga(antes.papel, antes.ativo)) return
  const barbearia = await repositorios.barbearias.buscarAtiva(tenant)
  const permitidos = barbearia?.assinatura?.funcionariosPermitidos
  if (permitidos === undefined) return
  const ativos = contarFuncionariosAtivos(await repositorios.equipe.listar(tenant))
  if (ativos < permitidos) return
  throw new ErroHttp(409, 'LIMITE_DE_FUNCIONARIOS', `A assinatura libera ${permitidos} funcionário(s) e já há ${ativos} ativo(s). Troque de plano na página Assinatura ou desative alguém.`)
}
