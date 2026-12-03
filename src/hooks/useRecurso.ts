import { useCallback, useEffect, useState } from 'react'

export type EstadoDoRecurso<Dados> = { situacao: 'carregando' } | { situacao: 'erro'; mensagem: string } | { situacao: 'pronto'; dados: Dados }

export interface Recurso<Dados> {
  estado: EstadoDoRecurso<Dados>
  /** Busca de novo sem trocar a tela por "carregando" (depois de salvar). */
  recarregar: () => Promise<void>
  /** Volta ao "carregando" e busca (botão "Tentar de novo"). */
  tentarDeNovo: () => Promise<void>
  /** Ajusta os dados já carregados sem ir ao servidor (a resposta de uma ação já traz o que mudou). Sem dados prontos, não faz nada. */
  atualizar: (ajustar: (dados: Dados) => Dados) => void
}

/** Nunca rejeita: falha vira `erro` com a mensagem para a tela. */
export async function buscarEstado<Dados>(buscar: () => Promise<Dados>): Promise<EstadoDoRecurso<Dados>> {
  try {
    return { situacao: 'pronto', dados: await buscar() }
  } catch (erro) {
    return { situacao: 'erro', mensagem: erro instanceof Error ? erro.message : 'Algo deu errado. Tente de novo.' }
  }
}

/**
 * Carrega um recurso ao abrir a tela e expõe como buscar de novo. Se `buscar` trocar de identidade, busca outra vez,
 * mas o estado anterior fica até a resposta chegar: para mostrar "carregando" de novo, remonte quem usa o hook com `key`.
 * `buscar` precisa ter identidade estável (função de módulo ou `useCallback`), senão recarrega a cada renderização.
 */
export function useRecurso<Dados>(buscar: () => Promise<Dados>): Recurso<Dados> {
  const [estado, definirEstado] = useState<EstadoDoRecurso<Dados>>({ situacao: 'carregando' })

  const recarregar = useCallback(async () => definirEstado(await buscarEstado(buscar)), [buscar])

  const tentarDeNovo = useCallback(async () => {
    definirEstado({ situacao: 'carregando' })
    await recarregar()
  }, [recarregar])

  const atualizar = useCallback((ajustar: (dados: Dados) => Dados) => {
    definirEstado((atual) => (atual.situacao === 'pronto' ? { situacao: 'pronto', dados: ajustar(atual.dados) } : atual))
  }, [])

  // O `ativo` evita atualizar o estado de um componente que já saiu (e o efeito duplo do StrictMode),
  // e descarta a resposta de uma busca antiga quando `buscar` mudou no meio do caminho.
  useEffect(() => {
    let ativo = true
    void buscarEstado(buscar).then((novo) => ativo && definirEstado(novo))
    return () => {
      ativo = false
    }
  }, [buscar])

  return { estado, recarregar, tentarDeNovo, atualizar }
}
