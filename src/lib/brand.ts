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

const ID_DO_ESTILO_DA_MARCA = 'estilo-da-marca'

const bloco = (seletor: string, hex: string): string =>
  `${seletor}{${Object.entries(variaveisDaMarca(hex)).map(([nome, valor]) => `${nome}:${valor}`).join(';')}}`

/** CSS da marca: o tom do tema claro em `:root` e o `corNoEscuro` em `.dark`. Cor fora da lista fixa cai na padrão. */
export function cssDaMarca(cor: string | undefined): string {
  const marca = marcaDaCor(cor) ?? marcaDaCor(COR_PADRAO)!
  return `${bloco(':root', marca.cor)}
${bloco('.dark', marca.corNoEscuro)}`
}

/**
 * Aplica a marca na página (ver `cssDaMarca`): o tom do tema claro em `:root` e o `corNoEscuro` em `.dark` (o preto vira quase branco, para o botão
 * não sumir no fundo escuro). As duas regras ficam num `<style>`, então trocar de tema não precisa reaplicar nada.
 * Cor fora da lista fixa cai na padrão. Devolve uma função de limpeza (sem efeito, mantida pela API).
 */
export function aplicarCorPrincipal(cor: string | undefined, documento: Document = document): () => void {
  const estilo = documento.getElementById(ID_DO_ESTILO_DA_MARCA) ?? documento.head.appendChild(Object.assign(documento.createElement('style'), { id: ID_DO_ESTILO_DA_MARCA }))
  estilo.textContent = cssDaMarca(cor)
  return () => {}
}
