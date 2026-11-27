import { randomInt } from 'node:crypto'

/** Sem I, L, O, 0 e 1: o código é lido em voz alta e digitado no WhatsApp, então não pode confundir letra com número. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const TAMANHO_DO_CODIGO = 6

export const FORMATO_DO_CODIGO = /^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$/

/** Código curto aleatório (ex.: `K7M2QX`). A unicidade é garantida pelo índice `(tenant, codigo)`; quem chama sorteia outro se repetir. */
export function sortearCodigo(): string {
  return Array.from({ length: TAMANHO_DO_CODIGO }, () => ALFABETO[randomInt(ALFABETO.length)]).join('')
}
