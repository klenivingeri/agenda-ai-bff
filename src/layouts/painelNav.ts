import type { Papel } from '../../shared/contracts.ts'
import { papelPodeAcessar, type PaginaDoPainel } from '../../shared/permissoes.ts'
import { BarChart3, CalendarDays, Contact, CreditCard, Scissors, Settings, UserRound, Users, type LucideIcon } from 'lucide-react'

export interface ItemDoPainel {
  pagina: PaginaDoPainel
  rota: string
  rotulo: string
  icone: LucideIcon
}

/** Itens do menu do painel. Quais aparecem para cada papel (admin, gerente, barbeiro) vem de `papelPodeAcessar` (ver `useItensDoPainel`). */
export const ITENS_PAINEL: readonly ItemDoPainel[] = [
  { pagina: 'agenda', rota: '/painel', rotulo: 'Agenda', icone: CalendarDays },
  { pagina: 'clientes', rota: '/painel/clientes', rotulo: 'Clientes', icone: Contact },
  { pagina: 'servicos', rota: '/painel/servicos', rotulo: 'Serviços', icone: Scissors },
  { pagina: 'equipe', rota: '/painel/equipe', rotulo: 'Equipe', icone: Users },
  { pagina: 'configuracao', rota: '/painel/configuracao', rotulo: 'Configuração', icone: Settings },
  { pagina: 'assinatura', rota: '/painel/assinatura', rotulo: 'Assinatura', icone: CreditCard },
  { pagina: 'perfil', rota: '/painel/perfil', rotulo: 'Perfil', icone: UserRound },
]

/** No celular estas páginas ficam no menu hambúrguer do cabeçalho, não na pílula. */
export const PAGINAS_NO_HAMBURGUER: readonly PaginaDoPainel[] = ['equipe', 'configuracao', 'assinatura']

/** Estatísticas de Serviços: no celular o botão do cabeçalho some e o acesso é por este item do hambúrguer (quem vê Serviços). */
export const ITEM_ESTATISTICAS: ItemDoPainel = { pagina: 'servicos', rota: '/painel/servicos?visao=estatisticas', rotulo: 'Estatísticas', icone: BarChart3 }

/** Só os itens que o papel pode abrir. Barbeiro vê Agenda e Perfil; o gerente também vê Clientes; o admin vê tudo. */
export function itensVisiveisParaPapel(papel: Papel): ItemDoPainel[] {
  return ITENS_PAINEL.filter((item) => papelPodeAcessar(papel, item.pagina))
}
