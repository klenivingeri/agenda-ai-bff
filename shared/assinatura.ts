/** Regras da assinatura que o BFF e a tela do painel dividem. A cobrança é uma assinatura mensal do Mercado Pago; cada barbearia tem a sua assinatura, criada na hora do checkout. */

/** `gratis` é o teste de 45 dias de toda barbearia nova; `mensal` é a assinatura paga no Mercado Pago. */
export const PERIODOS_DA_ASSINATURA = ['gratis', 'mensal'] as const
export type PeriodoDaAssinatura = (typeof PERIODOS_DA_ASSINATURA)[number]

/** Teto de funcionários do plano Ilimitado (5 pessoas ou mais). Número alto em vez de "sem limite" para as contas de vaga (`ativos < permitidos`) seguirem iguais. */
export const FUNCIONARIOS_ILIMITADOS = 999

/** Valor mensal padrão do plano Ilimitado (Premium), fixo: não depende de quantos usuários a barbearia tem. O dono muda o valor em Configurações do painel. */
export const PRECO_ILIMITADO_CENTAVOS = 10000

/**
 * Os planos pelo teto de funcionários (fora o admin). Usuários do plano = funcionários + 1 (o admin conta); o Ilimitado vale para 5 ou mais.
 */
export const PLANOS_DA_ASSINATURA: readonly { funcionarios: number; nome: string }[] = [
  { funcionarios: 0, nome: 'Simples' },
  { funcionarios: 1, nome: 'Equipe' },
  { funcionarios: 2, nome: 'Time' },
  { funcionarios: 3, nome: 'Salão' },
  { funcionarios: FUNCIONARIOS_ILIMITADOS, nome: 'Premium' },
]

/** Quantos usuários o plano tem, como aparece no título da assinatura no Mercado Pago: `1 usuário`, `2 usuários`, `5 a 10 usuários`. */
export const usuariosDoPlano = (funcionarios: number): string => (funcionarios >= FUNCIONARIOS_ILIMITADOS ? '5 a 10 usuários' : `${funcionarios + 1} ${funcionarios === 0 ? 'usuário' : 'usuários'}`)

/** Plano de quem ainda não tem assinatura definida: só o admin. */
export const FUNCIONARIOS_DO_PLANO_PADRAO = 0

/** Nome do plano pelos funcionários liberados; valor fora dos planos (dado antigo) cai no maior que couber. */
export const nomeDoPlano = (funcionarios: number): string => (PLANOS_DA_ASSINATURA.findLast((plano) => plano.funcionarios <= funcionarios) ?? PLANOS_DA_ASSINATURA[0]!).nome

export interface ValoresDaAssinatura {
  adminCentavos: number
  funcionarioCentavos: number
  /** Preço fixo do plano Ilimitado (Premium). */
  ilimitadoCentavos: number
}

/** Mesmo padrão do `agenda-ai-painel` (`shared/preco.ts`): vale quando nem a barbearia nem o sistema definiram o seu. */
export const VALORES_PADRAO: ValoresDaAssinatura = { adminCentavos: 1790, funcionarioCentavos: 2000, ilimitadoCentavos: PRECO_ILIMITADO_CENTAVOS }

/**
 * Mensalidade com o admin e `funcionarios` funcionários; o Ilimitado tem preço fixo.
 * `mensalidadeEmCentavos(2, { adminCentavos: 1000, funcionarioCentavos: 500, ilimitadoCentavos: 9000 })` é `2000`.
 */
export function mensalidadeEmCentavos(funcionarios: number, valores: ValoresDaAssinatura): number {
  if (funcionarios >= FUNCIONARIOS_ILIMITADOS) return valores.ilimitadoCentavos
  return valores.adminCentavos + valores.funcionarioCentavos * Math.max(funcionarios, 0)
}
