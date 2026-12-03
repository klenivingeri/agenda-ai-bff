import { useMemo } from 'react'
import type { AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { horaCheiaDoInicio, rotuloDaHora } from './gradeDaAgenda.ts'
import { useToqueDeBloqueio, type BloqueioPendente } from './useToqueDeBloqueio.ts'

interface BloqueiosDoDiaProps {
  data: string
  fuso: string
  /** Os bloqueios do dia, já filtrados pelo barbeiro escolhido. */
  bloqueios: readonly AgendamentoPainelDto[]
  aoBloquear?: (hora: string) => Promise<void>
  aoDesbloquear?: (codigo: string) => Promise<void>
}

/** Bloqueios do dia por hora cheia (minutos desde 00:00 -> código) e o toque que bloqueia ou desbloqueia uma hora. */
export function useBloqueiosDoDia({ data, fuso, bloqueios, aoBloquear, aoDesbloquear }: BloqueiosDoDiaProps) {
  const bloqueadas = useMemo(() => new Map(bloqueios.map((bloqueio) => [horaCheiaDoInicio(bloqueio, fuso, data), bloqueio.codigo] as const)), [bloqueios, fuso, data])
  const confirmar = async ({ minutos, acao }: BloqueioPendente): Promise<void> => {
    const codigo = bloqueadas.get(minutos)
    if (acao === 'bloquear') await aoBloquear?.(rotuloDaHora(minutos))
    else if (codigo !== undefined) await aoDesbloquear?.(codigo)
  }
  const toque = useToqueDeBloqueio(confirmar)
  return { bloqueadas, ...toque }
}
