import { COR_PADRAO, marcaDaCor } from '../../shared/marcas.ts'
import { gerarPaleta, hexParaHsl, hslParaHex, validarHex } from './colorPalette.ts'

function ajustarLuz(hex: string, novaLuz: (l: number) => number): string {
  const hsl = hexParaHsl(hex)
  return hslParaHex({ ...hsl, l: novaLuz(hsl.l) })
}

function luminanciaDoCanal(hex: string, inicio: number): number {
  const valor = parseInt(hex.slice(inicio, inicio + 2), 16) / 255
  return valor <= 0.03928 ? valor / 12.92 : ((valor + 0.055) / 1.055) ** 2.4
}

/** Luminância relativa (WCAG), de 0 (preto) a 1 (branco). */
export function luminancia(hex: string): number {
  validarHex(hex)
  return 0.2126 * luminanciaDoCanal(hex, 1) + 0.7152 * luminanciaDoCanal(hex, 3) + 0.0722 * luminanciaDoCanal(hex, 5)
}

/** Cor do texto (branco ou quase preto) com mais contraste sobre o fundo `hex`. */
export function corDeContraste(hex: string): string {
  const luz = luminancia(hex)
  const contrasteComBranco = 1.05 / (luz + 0.05)
  const contrasteComPreto = (luz + 0.05) / 0.05
  return contrasteComBranco >= contrasteComPreto ? '#FFFFFF' : '#0A0A0A'
}

/** Variáveis CSS da marca (`--brand-*`) derivadas da cor principal do tenant. */
export function variaveisDaMarca(hex: string): Record<string, string> {
  const paleta = gerarPaleta(hex)
  const realce = ajustarLuz(paleta.base, (l) => l + (100 - l) * 0.18)
  return {
    '--brand-default': paleta.base,
    '--brand-hover': realce,
    '--brand-progress': realce,
    '--brand-focus': ajustarLuz(paleta.base, (l) => l * 0.85),
    '--brand-pressed': ajustarLuz(paleta.base, (l) => l * 0.72),
    '--brand-disabled': paleta.clara,
    '--brand-soft': paleta.muitoClara,
    '--brand-dark': paleta.escuro,
    '--brand-contrast': corDeContraste(paleta.base),
  }
}

/**
 * Aplica a marca na página. O tom é o mesmo nos temas claro e escuro (não usa `corNoEscuro`).
 * Cor fora da lista fixa cai na padrão. Devolve uma função de limpeza (sem efeito, mantida pela API).
 */
export function aplicarCorPrincipal(cor: string | undefined, raiz: HTMLElement = document.documentElement): () => void {
  const marca = marcaDaCor(cor) ?? marcaDaCor(COR_PADRAO)!
  for (const [nome, valor] of Object.entries(variaveisDaMarca(marca.cor))) raiz.style.setProperty(nome, valor)
  return () => {}
}
