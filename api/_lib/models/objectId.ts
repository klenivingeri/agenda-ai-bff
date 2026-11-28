import { randomBytes } from 'node:crypto'

const FORMATO_DO_ID = /^[0-9a-f]{24}$/i
const BYTES_ALEATORIOS = randomBytes(5).toString('hex')
let contador = randomBytes(3).readUIntBE(0, 3)

/** Segundos desde 1970 (4 bytes) + 5 bytes aleatórios fixos por processo + contador de 3 bytes: não repete e cresce com o tempo. */
function gerarId(): string {
  contador = (contador + 1) % 0x1000000
  const segundos = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0')
  return `${segundos}${BYTES_ALEATORIOS}${contador.toString(16).padStart(6, '0')}`
}

/**
 * Id dos registros: texto hexadecimal de 24 caracteres, o formato de todos os ids já gravados no banco, que
 * continuam valendo sem conversão. Sem argumento gera um id novo; com texto, valida e guarda em minúsculas.
 * Exemplo: `const id = new ObjectId(); id.toHexString()`.
 */
export class ObjectId {
  private readonly hex: string

  constructor(id?: string | ObjectId) {
    if (id === undefined) {
      this.hex = gerarId()
      return
    }
    const texto = id instanceof ObjectId ? id.hex : id
    if (!ObjectId.isValid(texto)) throw new Error(`Id inválido (recebido: ${JSON.stringify(texto)}). Esperado: 24 caracteres hexadecimais.`)
    this.hex = texto.toLowerCase()
  }

  static isValid(id: unknown): id is string {
    return typeof id === 'string' && FORMATO_DO_ID.test(id)
  }

  toHexString(): string {
    return this.hex
  }

  toString(): string {
    return this.hex
  }

  /** Vira texto no JSON (respostas da API e `JSON.stringify`). */
  toJSON(): string {
    return this.hex
  }

  equals(outro: string | ObjectId): boolean {
    return this.hex === (typeof outro === 'string' ? outro.toLowerCase() : outro.hex)
  }
}
