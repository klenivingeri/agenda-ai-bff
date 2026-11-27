import { useEffect, useState } from 'react'
import type { AvisoDto } from '../../../../shared/contracts.ts'
import { Banner } from '@/components/ui/Banner.tsx'
import { avisoEmVigor, DURACAO_DO_AVISO_MS, jaViuAviso, marcarAvisoVisto } from '@/lib/aviso.ts'
import { sessaoStorage } from '@/services/storageService.ts'

/**
 * Aviso ao entrar no site (docs/explore.md, 8.7). Monte só depois que o servidor confirmou o aviso, com
 * `key={aviso.mensagem}`: a decisão de mostrar é tomada na montagem e vale uma vez por mensagem e sessão.
 * Fecha no X ou sozinho em 10 segundos.
 */
export function AvisoDoSite({ aviso }: { aviso: AvisoDto }) {
  const [aberto, definirAberto] = useState(() => avisoEmVigor(aviso, new Date()) && !jaViuAviso(sessaoStorage, aviso.mensagem))

  useEffect(() => {
    if (aberto) marcarAvisoVisto(sessaoStorage, aviso.mensagem)
  }, [aberto, aviso.mensagem])

  useEffect(() => {
    if (!aberto) return
    const temporizador = window.setTimeout(() => definirAberto(false), DURACAO_DO_AVISO_MS)
    return () => window.clearTimeout(temporizador)
  }, [aberto])

  if (!aberto) return null
  return <Banner tipo={aviso.tipo === 'ALERTA' ? 'alerta' : 'info'} mensagem={aviso.mensagem} aoFechar={() => definirAberto(false)} />
}
