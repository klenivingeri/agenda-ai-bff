import { SENHA_MINIMA } from '../../../shared/contracts.ts'
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'

const TAMANHO_DA_CHAVE = 64
const TAMANHO_DO_SAL = 16
const PARAMETROS_SCRYPT: ScryptOptions = { N: 16384, r: 8, p: 1 }
const PREFIXO = 'scrypt'

function derivarChave(senha: string, sal: Buffer): Promise<Buffer> {
  return new Promise((resolver, rejeitar) => {
    scrypt(senha, sal, TAMANHO_DA_CHAVE, PARAMETROS_SCRYPT, (erro, chave) => (erro ? rejeitar(erro) : resolver(chave)))
  })
}

/** Recusa senha curta demais. A mensagem diz o tamanho recebido, nunca a senha. */
export function validarSenha(senha: string): void {
  if (senha.length >= SENHA_MINIMA) return
  throw new Error(`Senha curta demais (${senha.length} caracteres). Esperado: ao menos ${SENHA_MINIMA}.`)
}

/** Gera `scrypt$<sal>$<chave>` (base64) com sal aleatório. Exemplo: `const hash = await gerarHashDeSenha('minha-senha')`. */
export async function gerarHashDeSenha(senha: string): Promise<string> {
  validarSenha(senha)
  const sal = randomBytes(TAMANHO_DO_SAL)
  const chave = await derivarChave(senha, sal)
  return [PREFIXO, sal.toString('base64'), chave.toString('base64')].join('$')
}

/** Confere a senha em tempo constante. Hash malformado conta como senha errada, não como erro. */
export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  const [prefixo, sal, chave] = hash.split('$')
  if (prefixo !== PREFIXO || !sal || !chave) return false
  const esperada = Buffer.from(chave, 'base64')
  const calculada = await derivarChave(senha, Buffer.from(sal, 'base64'))
  return esperada.length === calculada.length && timingSafeEqual(esperada, calculada)
}
