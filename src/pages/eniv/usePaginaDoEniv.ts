import { useEffect, useState } from 'react'
import type { PaginaDoEnivDto } from '../../../shared/contracts.ts'
import { clienteApi } from '@/services/apiClient.ts'

/** Sem resposta do servidor a página continua inteira: só fica sem a vitrine de clientes e com o WhatsApp genérico. */
const SEM_DADOS: PaginaDoEnivDto = { whatsapp: '', clientes: [] }

/** Busca o que a página do Eniv mostra além do texto fixo. Nunca derruba a página: a falha vira "sem dados". */
export function usePaginaDoEniv(): PaginaDoEnivDto {
  const [pagina, definirPagina] = useState<PaginaDoEnivDto>(SEM_DADOS)

  useEffect(() => {
    let ativo = true
    clienteApi
      .chamar<PaginaDoEnivDto>('/eniv/pagina')
      .then((dados) => ativo && definirPagina(dados))
      .catch(() => undefined)
    return () => {
      ativo = false
    }
  }, [])

  return pagina
}
