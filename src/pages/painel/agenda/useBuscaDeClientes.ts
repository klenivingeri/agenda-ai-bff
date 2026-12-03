import { useEffect, useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { useValorComAtraso } from '@/hooks/useValorComAtraso.ts'
import { buscarClientes } from '@/services/clientesService.ts'

export interface Busca {
  termo: string
  clientes: ClientePainelDto[]
}

/**
 * Clientes cujo nome ou telefone combina com o que foi digitado, junto do termo a que o resultado responde (sem isso não dá
 * para saber se a resposta é do que está na tela). Sem acesso à lista (barbeiro recebe 403) ou com erro, não há resultado:
 * o campo segue como texto livre.
 */
export function useBuscaDeClientes(texto: string): Busca | null {
  const termo = useValorComAtraso(texto.trim())
  const [busca, definir] = useState<Busca | null>(null)

  useEffect(() => {
    let atual = true
    const buscar = termo === '' ? Promise.resolve(null) : buscarClientes(termo, 1).then((r) => ({ termo, clientes: r.clientes }))
    buscar.catch(() => null).then((resultado) => atual && definir(resultado))
    return () => {
      atual = false
    }
  }, [termo])

  return busca
}
