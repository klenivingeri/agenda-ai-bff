import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { ErroHttp } from '../http/ErroHttp.ts'

const ALGORITMO = 'aes-256-gcm'
const TAMANHO_DO_IV = 12
const SEPARADOR = '.'

/** Chave em hex vira os 32 bytes do AES. Sem ela a API não grava telefone: falha clara em vez de gravar em claro. */
function bytesDaChave(chaveHex: string | undefined): Buffer {
  if (chaveHex) return Buffer.from(chaveHex, 'hex')
  throw new ErroHttp(500, 'CHAVE_DE_DADOS_AUSENTE', 'DATA_ENCRYPTION_KEY não configurada (recebido: ausente). Esperado: 32 bytes em hex no ambiente do servidor.')
}

/**
 * Cifra um texto com AES-256-GCM. O resultado é `iv.etiqueta.cifrado` em base64: o IV é novo a cada chamada
 * (o mesmo telefone gera textos diferentes) e a etiqueta detecta adulteração.
 * Exemplo: `decifrar(cifrar('5511999998888', chave), chave) === '5511999998888'`.
 */
export function cifrar(texto: string, chaveHex: string | undefined): string {
  const iv = randomBytes(TAMANHO_DO_IV)
  const cifra = createCipheriv(ALGORITMO, bytesDaChave(chaveHex), iv)
  const cifrado = Buffer.concat([cifra.update(texto, 'utf8'), cifra.final()])
  return [iv, cifra.getAuthTag(), cifrado].map((parte) => parte.toString('base64')).join(SEPARADOR)
}

/** Desfaz `cifrar`. Texto adulterado ou chave errada lançam erro (a etiqueta do GCM não confere). */
export function decifrar(textoCifrado: string, chaveHex: string | undefined): string {
  const [iv, etiqueta, cifrado] = textoCifrado.split(SEPARADOR).map((parte) => Buffer.from(parte, 'base64'))
  if (!iv || !etiqueta || !cifrado) {
    throw new Error(`Texto cifrado em formato inválido (${textoCifrado.split(SEPARADOR).length} partes). Esperado: iv.etiqueta.cifrado.`)
  }
  const decifra = createDecipheriv(ALGORITMO, bytesDaChave(chaveHex), iv)
  decifra.setAuthTag(etiqueta)
  return Buffer.concat([decifra.update(cifrado), decifra.final()]).toString('utf8')
}
