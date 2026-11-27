import { useEffect, useState } from 'react'

/** O valor só muda `atrasoMs` depois da última alteração: para buscar enquanto digita sem um pedido por tecla. */
export function useValorComAtraso<Valor>(valor: Valor, atrasoMs = 300): Valor {
  const [comAtraso, definirComAtraso] = useState(valor)

  useEffect(() => {
    const espera = setTimeout(() => definirComAtraso(valor), atrasoMs)
    return () => clearTimeout(espera)
  }, [valor, atrasoMs])

  return comAtraso
}
