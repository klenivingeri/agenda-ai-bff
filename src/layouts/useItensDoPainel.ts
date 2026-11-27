import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { itensVisiveisParaPapel, type ItemDoPainel } from './painelNav.ts'

/** Itens do menu do painel para o papel de quem está logado. */
export function useItensDoPainel(): ItemDoPainel[] {
  return itensVisiveisParaPapel(useUsuarioLogado().papel)
}
