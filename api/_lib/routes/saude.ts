import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'

/** Para conferir se a função está de pé, sem tocar no banco. */
export const consultarSaude: ExecutorDeRota = async () => respostaJson({ ok: true })
