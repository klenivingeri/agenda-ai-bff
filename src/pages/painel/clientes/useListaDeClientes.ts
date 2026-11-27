import { useCallback, useState } from 'react'
import type { ClientesPaginaDto } from '../../../../shared/clientes.ts'
import type { Recurso } from '@/hooks/useRecurso.ts'
import { useValorComAtraso } from '@/hooks/useValorComAtraso.ts'
import { buscarClientes } from '@/services/clientesService.ts'
import { useRecursoDoPainel } from '../useRecursoDoPainel.ts'

export interface ListaDeClientesBuscada {
  recurso: Recurso<ClientesPaginaDto>
  /** O que está no campo de busca agora. */
  busca: string
  /** Há uma busca valendo (o campo já "assentou" depois de digitar). */
  filtrada: boolean
  mudarBusca: (texto: string) => void
  irParaPagina: (pagina: number) => void
}

/** Busca e página da lista de clientes. Digitar leva de volta à primeira página, e a busca ao servidor espera a digitação parar. */
export function useListaDeClientes(): ListaDeClientesBuscada {
  const [busca, definirBusca] = useState('')
  const [pagina, irParaPagina] = useState(1)
  const termo = useValorComAtraso(busca)
  const buscar = useCallback(() => buscarClientes(termo, pagina), [termo, pagina])
  const recurso = useRecursoDoPainel(buscar)
  const mudarBusca = (texto: string) => {
    definirBusca(texto)
    irParaPagina(1)
  }

  return { recurso, busca, filtrada: termo.trim() !== '', mudarBusca, irParaPagina }
}
