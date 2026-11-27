/**
 * Conversões de cor e paleta da marca. A cor principal de cada barbearia chega como `#RRGGBB`
 * (configuração do tenant) e daqui saem os tons usados na interface.
 */
const HEX_RE = /^#[0-9A-Fa-f]{6}$/

export interface Hsl {
  h: number
  s: number
  l: number
}

export interface PaletaDaMarca {
  escuro: string
  base: string
  suave: string
  clara: string
  muitoClara: string
}

export const ehHexValido = (valor: unknown): valor is string => typeof valor === 'string' && HEX_RE.test(valor)

export function validarHex(hex: string): void {
  if (!ehHexValido(hex)) throw new Error(`Cor inválida: "${hex}". Formato esperado: #RRGGBB (ex.: #F97316).`)
}

const canal = (hex: string, inicio: number): number => parseInt(hex.slice(inicio, inicio + 2), 16) / 255

function matizEmGraus(r: number, g: number, b: number, max: number, delta: number): number {
  let base: number
  if (max === r) base = ((g - b) / delta) % 6
  else if (max === g) base = (b - r) / delta + 2
  else base = (r - g) / delta + 4
  const graus = base * 60
  return graus < 0 ? graus + 360 : graus
}

/** `#RRGGBB` -> { h: 0-360, s: 0-100, l: 0-100 }. */
export function hexParaHsl(hex: string): Hsl {
  validarHex(hex)
  const r = canal(hex, 1)
  const g = canal(hex, 3)
  const b = canal(hex, 5)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const luz = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: luz * 100 }
  const delta = max - min
  const saturacao = delta / (1 - Math.abs(2 * luz - 1))
  return { h: matizEmGraus(r, g, b, max, delta), s: saturacao * 100, l: luz * 100 }
}

const limitar = (valor: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, valor))

function rgbDoMatiz(h: number, c: number, x: number): readonly [number, number, number] {
  if (h < 60) return [c, x, 0]
  if (h < 120) return [x, c, 0]
  if (h < 180) return [0, c, x]
  if (h < 240) return [0, x, c]
  if (h < 300) return [x, 0, c]
  return [c, 0, x]
}

const canalParaHex = (valor: number): string =>
  Math.round(limitar(valor, 0, 1) * 255)
    .toString(16)
    .padStart(2, '0')

/** { h: 0-360, s: 0-100, l: 0-100 } -> `#RRGGBB` (maiúsculo). */
export function hslParaHex({ h, s, l }: Hsl): string {
  const matiz = ((h % 360) + 360) % 360
  const saturacao = limitar(s, 0, 100) / 100
  const luz = limitar(l, 0, 100) / 100
  const c = (1 - Math.abs(2 * luz - 1)) * saturacao
  const x = c * (1 - Math.abs(((matiz / 60) % 2) - 1))
  const m = luz - c / 2
  const [r, g, b] = rgbDoMatiz(matiz, c, x)
  return `#${canalParaHex(r + m)}${canalParaHex(g + m)}${canalParaHex(b + m)}`.toUpperCase()
}

interface FatorDeTom {
  luz: (l: number) => number
  saturacao: (s: number) => number
}

const clarear = (parte: number) => (l: number) => l + (100 - l) * parte

const TONS: Record<Exclude<keyof PaletaDaMarca, 'base'>, FatorDeTom> = {
  escuro: { luz: (l) => Math.max(l * 0.22, 6), saturacao: (s) => s * 0.9 },
  suave: { luz: clarear(0.38), saturacao: (s) => s * 0.85 },
  clara: { luz: clarear(0.68), saturacao: (s) => s * 0.65 },
  muitoClara: { luz: clarear(0.9), saturacao: (s) => s * 0.45 },
}

/** Cor principal -> cinco tons do mesmo matiz, do mais escuro ao mais claro. */
export function gerarPaleta(hex: string): PaletaDaMarca {
  const { h, s, l } = hexParaHsl(hex)
  const tom = (fator: FatorDeTom): string => hslParaHex({ h, s: fator.saturacao(s), l: fator.luz(l) })
  return {
    escuro: tom(TONS.escuro),
    base: hex.toUpperCase(),
    suave: tom(TONS.suave),
    clara: tom(TONS.clara),
    muitoClara: tom(TONS.muitoClara),
  }
}
