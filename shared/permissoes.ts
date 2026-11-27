import type { Papel } from './contracts.ts'

/** Páginas do painel que dependem do papel. A mesma tabela decide o menu, a rota do front e a checagem no BFF. */
export const PAGINAS_DO_PAINEL = ['agenda', 'clientes', 'servicos', 'equipe', 'configuracao', 'assinatura', 'perfil'] as const
export type PaginaDoPainel = (typeof PAGINAS_DO_PAINEL)[number]

const TODOS_OS_PAPEIS: readonly Papel[] = ['ADMIN', 'MANAGER', 'BARBER']

/** Barbeiro e gerente operam a agenda e não configuram nada; só o admin mexe em serviços, equipe e configuração (docs/explore.md, 2.7). Clientes (editar nome e telefone, excluir) é do admin e do gerente. */
const PAPEIS_POR_PAGINA: Record<PaginaDoPainel, readonly Papel[]> = {
  agenda: TODOS_OS_PAPEIS,
  perfil: TODOS_OS_PAPEIS,
  clientes: ['ADMIN', 'MANAGER'],
  servicos: ['ADMIN'],
  equipe: ['ADMIN'],
  configuracao: ['ADMIN'],
  assinatura: ['ADMIN'],
}

/** Agendar pelo painel, em qualquer dia e horário (evento, grupo), é do admin e do gerente; barbeiro só opera a agenda. */
export const papelPodeAgendarPeloPainel = (papel: Papel): boolean => papel === 'ADMIN' || papel === 'MANAGER'

/** Quem recebe os avisos de agendamento: admin e gerente por cargo; o barbeiro só com a permissão `recebeAvisos` (docs/explore.md, 2.6). */
export const recebeAvisosDeAgendamento = (papel: Papel, permissaoRecebeAvisos: boolean): boolean => papel !== 'BARBER' || permissaoRecebeAvisos

/** `papelPodeAcessar('BARBER', 'equipe')` é `false`. */
export function papelPodeAcessar(papel: Papel, pagina: PaginaDoPainel): boolean {
  return PAPEIS_POR_PAGINA[pagina].includes(papel)
}
