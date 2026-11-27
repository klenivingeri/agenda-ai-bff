/** Regras da assinatura que o BFF e a tela do painel dividem. O dono do sistema define período, valores e vagas no `agenda-ai-painel`. */

export const PERIODOS_DA_ASSINATURA = ['gratis', 'mensal', 'trimestral', 'semestral', 'anual'] as const
export type PeriodoDaAssinatura = (typeof PERIODOS_DA_ASSINATURA)[number]

export const MESES_POR_PERIODO: Record<PeriodoDaAssinatura, number> = { gratis: 0, mensal: 1, trimestral: 3, semestral: 6, anual: 12 }

/**
 * Por enquanto são 4 planos: 0 funcionário (Simples, só o admin, 1/1), 1 (1/2), 2 (1/3) e 3 (1/4). Este é o teto de funcionários, sem contar o admin;
 * o painel do dono usa o mesmo número ao validar.
 */
export const MAXIMO_DE_FUNCIONARIOS = 3

/** Os 4 planos pelo teto de funcionários (fora o admin). Usuários do plano = funcionários + 1 (o admin conta). O painel do dono repete estes nomes. */
export const PLANOS_DA_ASSINATURA: readonly { funcionarios: number; nome: string }[] = [
  { funcionarios: 0, nome: 'Simples' },
  { funcionarios: 1, nome: 'Equipe' },
  { funcionarios: 2, nome: 'Profissional' },
  { funcionarios: 3, nome: 'Premium' },
]

/** Plano de quem ainda não tem assinatura definida: só o admin. */
export const FUNCIONARIOS_DO_PLANO_PADRAO = 0

/** Nome do plano pelos funcionários liberados; valor fora dos 4 planos (dado antigo) cai no maior que couber. */
export const nomeDoPlano = (funcionarios: number): string => (PLANOS_DA_ASSINATURA.findLast((plano) => plano.funcionarios <= funcionarios) ?? PLANOS_DA_ASSINATURA[0]!).nome

export interface ValoresDaAssinatura {
  adminCentavos: number
  funcionarioCentavos: number
}

/** Mesmo padrão do `agenda-ai-painel` (`shared/preco.ts`): vale quando nem a barbearia nem o sistema definiram o seu. */
export const VALORES_PADRAO: ValoresDaAssinatura = { adminCentavos: 1790, funcionarioCentavos: 2000 }

/** Mensalidade com o admin e `funcionarios` funcionários. `mensalidadeEmCentavos(2, { adminCentavos: 1000, funcionarioCentavos: 500 })` é `2000`. */
export function mensalidadeEmCentavos(funcionarios: number, valores: ValoresDaAssinatura): number {
  return valores.adminCentavos + valores.funcionarioCentavos * Math.max(funcionarios, 0)
}
