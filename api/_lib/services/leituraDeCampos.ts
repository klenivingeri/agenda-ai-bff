import { ErroHttp } from '../http/ErroHttp.ts'

/** Leitores de campo do corpo JSON: cada um valida um valor e lança 400 com o recebido e o esperado. Usados pelas validações do catálogo e da configuração. */

export type Objeto = Record<string, unknown>

/** Mostra o valor recebido na mensagem de erro, sem despejar textos enormes. */
export function descrever(recebido: unknown): string {
  if (recebido === undefined) return 'ausente'
  if (typeof recebido === 'string') return JSON.stringify(recebido.length > 40 ? `${recebido.slice(0, 40)}…` : recebido)
  if (typeof recebido === 'number' || typeof recebido === 'boolean' || recebido === null) return String(recebido)
  return Array.isArray(recebido) ? 'lista' : typeof recebido
}

export function campoInvalido(campo: string, recebido: unknown, esperado: string): ErroHttp {
  return new ErroHttp(400, 'CAMPO_INVALIDO', `Campo "${campo}" inválido (recebido: ${descrever(recebido)}). Esperado: ${esperado}.`)
}

export function lerObjeto(valor: unknown, campo: string): Objeto {
  if (typeof valor === 'object' && valor !== null && !Array.isArray(valor)) return valor as Objeto
  throw campoInvalido(campo, valor, 'objeto')
}

export function lerLista(valor: unknown, campo: string, maximo: number): unknown[] {
  if (!Array.isArray(valor)) throw campoInvalido(campo, valor, 'lista')
  if (valor.length > maximo) throw campoInvalido(campo, `${valor.length} itens`, `lista com no máximo ${maximo} itens`)
  return valor
}

/** Texto aparado, de 1 a `maximo` caracteres. */
export function lerTexto(valor: unknown, campo: string, maximo: number): string {
  const texto = typeof valor === 'string' ? valor.trim() : ''
  if (texto.length >= 1 && texto.length <= maximo) return texto
  throw campoInvalido(campo, valor, `texto de 1 a ${maximo} caracteres`)
}

/** Texto aparado que pode ser vazio (ex.: descrição). */
export function lerTextoLivre(valor: unknown, campo: string, maximo: number): string {
  if (typeof valor === 'string' && valor.trim().length <= maximo) return valor.trim()
  throw campoInvalido(campo, valor, `texto de até ${maximo} caracteres`)
}

export function lerBooleano(valor: unknown, campo: string): boolean {
  if (typeof valor === 'boolean') return valor
  throw campoInvalido(campo, valor, 'verdadeiro ou falso')
}

export interface FaixaNumerica {
  minimo: number
  maximo: number
  inteiro: boolean
}

export function lerNumero(valor: unknown, campo: string, faixa: FaixaNumerica): number {
  const dentro = typeof valor === 'number' && Number.isFinite(valor) && valor >= faixa.minimo && valor <= faixa.maximo
  if (dentro && (!faixa.inteiro || Number.isInteger(valor))) return valor
  throw campoInvalido(campo, valor, `${faixa.inteiro ? 'inteiro' : 'número'} entre ${faixa.minimo} e ${faixa.maximo}`)
}

/** Valor em reais com no máximo duas casas, para não gravar fração de centavo. */
export function lerPreco(valor: unknown, campo: string, faixa: FaixaNumerica): number {
  const preco = lerNumero(valor, campo, faixa)
  const centavos = Math.round(preco * 100)
  if (Math.abs(centavos / 100 - preco) < 1e-9) return centavos / 100
  throw campoInvalido(campo, valor, 'valor com no máximo duas casas decimais')
}

/** Um valor entre os permitidos (texto ou número), para campos que são listas fixas. */
export function lerEnumerado<Valor extends string | number>(valor: unknown, campo: string, permitidos: readonly Valor[]): Valor {
  const encontrado = permitidos.find((permitido) => permitido === valor)
  if (encontrado !== undefined) return encontrado
  throw campoInvalido(campo, valor, `um de ${JSON.stringify(permitidos)}`)
}

/** Texto aparado que tem de casar com `formato`. */
export function lerTextoNoFormato(valor: unknown, campo: string, formato: RegExp, esperado: string): string {
  if (typeof valor === 'string' && formato.test(valor.trim())) return valor.trim()
  throw campoInvalido(campo, valor, esperado)
}

/** Data em ISO 8601 ou `null`. Devolve um `Date` válido. */
export function lerDataOuNula(valor: unknown, campo: string): Date | null {
  if (valor === null) return null
  const data = typeof valor === 'string' ? new Date(valor) : null
  if (data && !Number.isNaN(data.getTime())) return data
  throw campoInvalido(campo, valor, 'data em ISO 8601 (ex.: 2026-12-24T09:00:00.000Z) ou null')
}
