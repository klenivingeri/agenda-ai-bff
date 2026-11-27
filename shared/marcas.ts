/**
 * Cores da marca permitidas. A barbearia escolhe uma destas (não há seletor livre), assim nenhuma cor
 * quebra o layout. Cada marca tem um tom para o tema claro e outro para o escuro: no escuro o tom é mais
 * claro, para o botão não sumir no fundo (o preto vira quase branco). O texto sobre a marca é calculado
 * pelo contraste (src/lib/brand.ts).
 *
 * `cor` (o tom do tema claro) é o que fica gravado em `aparencia.corPrincipal`.
 */
export interface MarcaDoSite {
  nome: string
  cor: string
  corNoEscuro: string
}

export const MARCAS: readonly MarcaDoSite[] = [
  { nome: 'Laranja', cor: '#F97316', corNoEscuro: '#FB923C' },
  { nome: 'Azul', cor: '#2563EB', corNoEscuro: '#60A5FA' },
  { nome: 'Verde', cor: '#15803D', corNoEscuro: '#4ADE80' },
  { nome: 'Roxo', cor: '#7C3AED', corNoEscuro: '#A78BFA' },
  { nome: 'Rosa', cor: '#DB2777', corNoEscuro: '#F472B6' },
  { nome: 'Vermelho', cor: '#DC2626', corNoEscuro: '#F87171' },
  { nome: 'Madeira', cor: '#8B5A2B', corNoEscuro: '#C08A52' },
  { nome: 'Cinza', cor: '#525252', corNoEscuro: '#A3A3A3' },
  { nome: 'Preto', cor: '#171717', corNoEscuro: '#F5F5F5' },
]

export const COR_PADRAO = '#F97316'

/** Tema do painel de quem ainda não escolheu (ou cuja cor gravada não é mais uma das marcas). */
export const COR_PADRAO_DO_PAINEL = '#2563EB'

export const marcaDaCor = (cor: unknown): MarcaDoSite | undefined => MARCAS.find((marca) => marca.cor === cor)

export const ehMarcaValida = (cor: unknown): cor is string => marcaDaCor(cor) !== undefined
