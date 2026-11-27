/**
 * Decide se o menu em pílula fica visível: some ao rolar para baixo, volta ao rolar para cima e
 * fica sempre visível no topo ou quando a página nem rola. Sem mudança de posição, mantém o estado.
 */
export function calcularVisibilidade(atual: number, anterior: number, paginaRola: boolean, visivelAgora: boolean): boolean {
  if (!paginaRola || atual <= 0) return true
  if (atual > anterior) return false
  if (atual < anterior) return true
  return visivelAgora
}
