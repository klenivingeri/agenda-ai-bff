import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'

/**
 * Gera os ícones PNG do PWA e o favicon.ico a partir do desenho de `icon.svg`, sem dependência de imagem:
 * desenhamos as mesmas formas (fundo arredondado, duas rodas e duas lâminas cruzadas) com supersampling.
 * Uso: `node scripts/gerarIcones.ts branding/<tenant>`.
 * Quando o ícone definitivo chegar, troque o desenho aqui ou coloque os PNGs na pasta do tenant à mão.
 */

type Cor = readonly [number, number, number]
type Ponto = readonly [number, number]

const FUNDO: Cor = [0x17, 0x17, 0x17]
const TRACO: Cor = [0xf9, 0x73, 0x16]
const LADO_BASE = 512
const AMOSTRAS = 4
const RAIO_CANTO = 112
const ESPESSURA = 28
const RODAS: readonly Ponto[] = [[170, 386], [342, 386]]
const RAIO_RODA = 46
const LAMINAS: readonly (readonly [Ponto, Ponto])[] = [[[196, 346], [330, 118]], [[316, 346], [182, 118]]]

interface Variante { arquivo: string; lado: number; sangrado: boolean }

/** `sangrado`: fundo até a borda e desenho menor, porque o sistema recorta o ícone "maskable" em formas diferentes. */
const VARIANTES: readonly Variante[] = [
  { arquivo: 'icon-192.png', lado: 192, sangrado: false },
  { arquivo: 'icon-512.png', lado: 512, sangrado: false },
  { arquivo: 'icon-maskable-512.png', lado: 512, sangrado: true },
  { arquivo: 'apple-touch-icon.png', lado: 180, sangrado: true },
]
const ESCALA_SANGRADO = 0.7

const distanciaAoSegmento = ([x, y]: Ponto, [[ax, ay], [bx, by]]: readonly [Ponto, Ponto]): number => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy))
}

const dentroDoFundo = ([x, y]: Ponto, sangrado: boolean): boolean => {
  if (sangrado) return true
  const [cx, cy] = [Math.min(Math.max(x, RAIO_CANTO), LADO_BASE - RAIO_CANTO), Math.min(Math.max(y, RAIO_CANTO), LADO_BASE - RAIO_CANTO)]
  return Math.hypot(x - cx, y - cy) <= RAIO_CANTO
}

const dentroDoTraco = ([x, y]: Ponto): boolean => {
  const naRoda = RODAS.some(([cx, cy]) => Math.abs(Math.hypot(x - cx, y - cy) - RAIO_RODA) <= ESPESSURA / 2)
  return naRoda || LAMINAS.some((lamina) => distanciaAoSegmento([x, y], lamina) <= ESPESSURA / 2)
}

/** Posição no espaço de 512 do desenho, já com o desenho encolhido no ícone sangrado. */
const posicaoNoDesenho = (x: number, y: number, { lado, sangrado }: Variante): Ponto => {
  const zoom = sangrado ? ESCALA_SANGRADO : 1
  const centro = LADO_BASE / 2
  const base = (v: number): number => (v * LADO_BASE) / lado
  return [centro + (base(x) - centro) / zoom, centro + (base(y) - centro) / zoom]
}

const amostrasDoPixel = (px: number, py: number): Ponto[] =>
  Array.from({ length: AMOSTRAS * AMOSTRAS }, (_, n): Ponto => [px + ((n % AMOSTRAS) + 0.5) / AMOSTRAS, py + (Math.floor(n / AMOSTRAS) + 0.5) / AMOSTRAS])

/** Cobertura (0 a 1) do fundo e do traço no pixel, pela média das amostras. O fundo não encolhe com o desenho. */
function coberturaDoPixel(px: number, py: number, variante: Variante): { fundo: number; traco: number } {
  const amostras = amostrasDoPixel(px, py)
  const media = (dentro: (amostra: Ponto) => boolean): number => amostras.filter(dentro).length / amostras.length
  return {
    fundo: media(([x, y]) => dentroDoFundo(posicaoNoDesenho(x, y, { ...variante, sangrado: false }), variante.sangrado)),
    traco: media(([x, y]) => dentroDoTraco(posicaoNoDesenho(x, y, variante))),
  }
}

function pixelRgba(px: number, py: number, variante: Variante): number[] {
  const { fundo, traco } = coberturaDoPixel(px, py, variante)
  const alfa = Math.max(fundo, traco)
  if (alfa === 0) return [0, 0, 0, 0]
  const mistura = (i: number): number => Math.round((FUNDO[i]! * (alfa - traco) + TRACO[i]! * traco) / alfa)
  return [mistura(0), mistura(1), mistura(2), Math.round(alfa * 255)]
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

const crc32 = (bytes: Buffer): number => {
  let c = 0xffffffff
  for (const b of bytes) c = TABELA_CRC[(c ^ b) & 0xff]! ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function bloco(tipo: string, dados: Buffer): Buffer {
  const corpo = Buffer.concat([Buffer.from(tipo, 'ascii'), dados])
  const [tamanho, soma] = [Buffer.alloc(4), Buffer.alloc(4)]
  tamanho.writeUInt32BE(dados.length)
  soma.writeUInt32BE(crc32(corpo))
  return Buffer.concat([tamanho, corpo, soma])
}

function codificarPng(variante: Variante): Buffer {
  const { lado } = variante
  const linhas = Buffer.alloc(lado * (lado * 4 + 1))
  for (let y = 0; y < lado; y++) {
    const inicio = y * (lado * 4 + 1)
    for (let x = 0; x < lado; x++) Buffer.from(pixelRgba(x, y, variante)).copy(linhas, inicio + 1 + x * 4)
  }
  const cabecalho = Buffer.alloc(13)
  cabecalho.writeUInt32BE(lado, 0)
  cabecalho.writeUInt32BE(lado, 4)
  cabecalho.set([8, 6, 0, 0, 0], 8)
  const assinatura = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  return Buffer.concat([assinatura, bloco('IHDR', cabecalho), bloco('IDAT', deflateSync(linhas)), bloco('IEND', Buffer.alloc(0))])
}

/** Tamanhos do favicon.ico: o navegador escolhe o que mais se aproxima do que precisa. */
const LADOS_DO_FAVICON = [16, 32, 48]

/** Um .ico com os PNGs dentro (formato aceito por todos os navegadores atuais): cabeçalho, uma entrada por imagem e os PNGs em seguida. */
function codificarIco(lados: readonly number[]): Buffer {
  const pngs = lados.map((lado) => codificarPng({ arquivo: '', lado, sangrado: false }))
  const cabecalho = Buffer.alloc(6)
  cabecalho.writeUInt16LE(1, 2)
  cabecalho.writeUInt16LE(lados.length, 4)
  let deslocamento = cabecalho.length + 16 * lados.length
  const entradas = lados.map((lado, i) => {
    const entrada = Buffer.alloc(16)
    entrada.set([lado, lado], 0)
    entrada.writeUInt16LE(1, 4)
    entrada.writeUInt16LE(32, 6)
    entrada.writeUInt32LE(pngs[i]?.length ?? 0, 8)
    entrada.writeUInt32LE(deslocamento, 12)
    deslocamento += pngs[i]?.length ?? 0
    return entrada
  })
  return Buffer.concat([cabecalho, ...entradas, ...pngs])
}

const pasta = process.argv[2]
if (!pasta) throw new Error('Pasta do tenant ausente. Uso: node scripts/gerarIcones.ts branding/<tenant>')
for (const variante of VARIANTES) {
  writeFileSync(join(pasta, variante.arquivo), codificarPng(variante))
  console.log(`${join(pasta, variante.arquivo)} (${variante.lado}x${variante.lado})`)
}
writeFileSync(join(pasta, 'favicon.ico'), codificarIco(LADOS_DO_FAVICON))
console.log(`${join(pasta, 'favicon.ico')} (${LADOS_DO_FAVICON.join(', ')} px)`)
