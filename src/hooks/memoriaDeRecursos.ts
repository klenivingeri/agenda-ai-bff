import type { EstadoDoRecurso } from './useRecurso.ts'

/** Quantas respostas ficam guardadas (uma por período visto): a Agenda é navegada dia a dia, 20 cobrem o vaivém sem crescer sem fim. */
export const MAXIMO_DE_RESPOSTAS_GUARDADAS = 20

export type MemoriaDeRecursos<Dados> = ReadonlyMap<string, EstadoDoRecurso<Dados>>

/**
 * Guarda o resultado de `chave`, a mais recente por último; passando do limite, sai a mais antiga. Uma falha da busca em segundo
 * plano (`emSegundoPlano`) não apaga o que já estava na tela: erro só aparece onde não há dados para mostrar.
 */
export function guardarResultado<Dados>(memoria: MemoriaDeRecursos<Dados>, chave: string, estado: EstadoDoRecurso<Dados>, emSegundoPlano: boolean): MemoriaDeRecursos<Dados> {
  if (emSegundoPlano && estado.situacao === 'erro' && memoria.get(chave)?.situacao === 'pronto') return memoria
  const nova = new Map(memoria)
  nova.delete(chave)
  nova.set(chave, estado)
  for (const antiga of nova.keys()) {
    if (nova.size <= MAXIMO_DE_RESPOSTAS_GUARDADAS) break
    nova.delete(antiga)
  }
  return nova
}

/** Depois de uma gravação os outros períodos guardados podem estar velhos: fica só o que acabou de ser lido ou ajustado. */
export function soComEste<Dados>(chave: string, estado: EstadoDoRecurso<Dados>): MemoriaDeRecursos<Dados> {
  return new Map([[chave, estado]])
}
