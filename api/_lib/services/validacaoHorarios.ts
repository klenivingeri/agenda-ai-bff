import { LIMITES_HORARIOS } from '../../../shared/contracts.ts'
import { campoInvalido, lerNumero } from './leituraDeCampos.ts'
import type { PedidoDeHorarios } from './horariosLivres.ts'

const FORMATO_ID = /^[0-9a-f]{24}$/i
const SO_DIGITOS = /^\d+$/

/** Texto numérico da query vira número; qualquer outra coisa segue como texto e falha mostrando o recebido. */
function lerDuracao(texto: string | null): number {
  const valor = texto !== null && SO_DIGITOS.test(texto) ? Number(texto) : (texto ?? undefined)
  return lerNumero(valor, 'duracao', { minimo: 1, maximo: LIMITES_HORARIOS.duracaoMaximaMin, inteiro: true })
}

function lerBarbeiro(texto: string | null): string | null {
  if (texto === null) return null
  if (FORMATO_ID.test(texto)) return texto.toLowerCase()
  throw campoInvalido('barbeiro', texto, 'id do barbeiro (24 caracteres hexadecimais) ou ausente')
}

/** Query de `GET /horarios`: `duracao` (minutos, obrigatória) e `barbeiro` (opcional). */
export function lerPedidoDeHorarios(parametros: URLSearchParams): PedidoDeHorarios {
  return { duracaoMin: lerDuracao(parametros.get('duracao')), barbeiroId: lerBarbeiro(parametros.get('barbeiro')) }
}
