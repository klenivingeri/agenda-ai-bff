import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { guardarResultado, soComEste, type MemoriaDeRecursos } from '@/hooks/memoriaDeRecursos.ts'
import { buscarEstado, useRecurso, type EstadoDoRecurso, type Recurso } from '@/hooks/useRecurso.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

/**
 * Carrega um recurso do painel ao abrir a tela (catálogo, configuração, equipe) e expõe como buscar de novo.
 * Um 401 no meio do uso leva ao login. `buscar` precisa ter identidade estável (função de módulo).
 */
export function useRecursoDoPainel<Dados>(buscar: () => Promise<Dados>): Recurso<Dados> {
  const comSessao = useComSessaoVencida()
  const buscarComSessao = useCallback(() => comSessao(buscar), [comSessao, buscar])
  return useRecurso(buscarComSessao)
}

const CARREGANDO = { situacao: 'carregando' } as const

type DefinirMemoria<Dados> = Dispatch<SetStateAction<MemoriaDeRecursos<Dados>>>

/** Ler de novo, ajustar na tela e tentar de novo: toda gravação descarta os outros períodos guardados (podem estar velhos). */
function useGravacoesDaMemoria<Dados>(chave: string, buscar: () => Promise<Dados>, definirMemoria: DefinirMemoria<Dados>) {
  const recarregar = useCallback(async () => {
    definirMemoria(soComEste(chave, await buscarEstado(buscar)))
  }, [buscar, chave, definirMemoria])

  const tentarDeNovo = useCallback(async () => {
    definirMemoria(new Map())
    await recarregar()
  }, [recarregar, definirMemoria])

  const atualizar = useCallback((ajustar: (dados: Dados) => Dados) => {
    definirMemoria((atual) => {
      const estado = atual.get(chave)
      return estado?.situacao === 'pronto' ? soComEste(chave, { situacao: 'pronto', dados: ajustar(estado.dados) }) : atual
    })
  }, [chave, definirMemoria])

  return { recarregar, tentarDeNovo, atualizar }
}

/**
 * Como `useRecursoDoPainel`, para um recurso que muda de `chave` (a Agenda anda de dia em dia): o que já foi visto aparece na hora
 * e é buscado de novo por baixo, e o que nunca foi visto mostra "carregando" em vez dos dados do período anterior.
 * `buscar` precisa mudar de identidade junto com a `chave`.
 */
export function useRecursoDoPainelPorChave<Dados>(chave: string, buscar: () => Promise<Dados>): Recurso<Dados> {
  const comSessao = useComSessaoVencida()
  const buscarComSessao = useCallback(() => comSessao(buscar), [comSessao, buscar])
  const [memoria, definirMemoria] = useState<MemoriaDeRecursos<Dados>>(new Map())
  const gravacoes = useGravacoesDaMemoria(chave, buscarComSessao, definirMemoria)

  // Busca ao abrir e ao trocar de chave, mesmo quando já há o que mostrar (revalida por baixo). `ativo` descarta a resposta de uma chave que já saiu.
  useEffect(() => {
    let ativo = true
    void buscarEstado(buscarComSessao).then((novo) => ativo && definirMemoria((atual) => guardarResultado(atual, chave, novo, true)))
    return () => {
      ativo = false
    }
  }, [buscarComSessao, chave])

  const estado: EstadoDoRecurso<Dados> = memoria.get(chave) ?? CARREGANDO
  return { estado, ...gravacoes }
}
