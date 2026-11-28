import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import type { LoginGooglePedidoDto } from '../../shared/contracts.ts'
import { entrarNoPainel, sairDoPainel } from '@/services/autenticacaoService.ts'
import { buscarEstadoDaSessao } from './buscarEstadoDaSessao.ts'
import type { EstadoDaSessao } from './estadoDaSessao.ts'
import type { ContextoDaSessao } from './sessaoContext.ts'

type DefinirEstado = Dispatch<SetStateAction<EstadoDaSessao>>

/** Consulta a sessão ao montar. O `ativo` evita atualizar o estado de um componente que já saiu (e o efeito duplo do StrictMode). */
function useCarregarSessaoAoMontar(definirEstado: DefinirEstado): void {
  useEffect(() => {
    let ativo = true
    void buscarEstadoDaSessao().then((estado) => ativo && definirEstado(estado))
    return () => {
      ativo = false
    }
  }, [definirEstado])
}

/**
 * Ao voltar para a aba, confere se a sessão ainda vale: quem deixou o painel aberto e voltou depois do vencimento vai ao login.
 * Só a falta de sessão derruba a tela; sem conexão ou erro do servidor, o usuário segue com o que já tem.
 */
function useRevalidarAoVoltar(definirEstado: DefinirEstado): void {
  useEffect(() => {
    const aoMudarVisibilidade = () => {
      if (document.visibilityState !== 'visible') return
      void buscarEstadoDaSessao().then((estado) => estado.situacao !== 'erro' && definirEstado(estado))
    }
    document.addEventListener('visibilitychange', aoMudarVisibilidade)
    return () => document.removeEventListener('visibilitychange', aoMudarVisibilidade)
  }, [definirEstado])
}

/** Entrar e sair: só mudam o estado quando o servidor confirma (entrar) ou independentemente do resultado (sair). */
function useEntrarESair(definirEstado: DefinirEstado): Pick<ContextoDaSessao, 'entrar' | 'sair'> {
  const entrar = useCallback(async (pedido: LoginGooglePedidoDto) => {
    definirEstado({ situacao: 'autenticado', usuario: (await entrarNoPainel(pedido)).usuario })
  }, [definirEstado])

  const sair = useCallback(async () => {
    await sairDoPainel().catch(() => undefined)
    definirEstado({ situacao: 'anonimo', motivo: 'nenhum' })
  }, [definirEstado])

  return { entrar, sair }
}

/** Mantém o estado da sessão do painel: carrega na abertura, entra, sai e revalida. */
export function useGerenciarSessao(): ContextoDaSessao {
  const [estado, definirEstado] = useState<EstadoDaSessao>({ situacao: 'carregando' })
  const recarregar = useCallback(async () => definirEstado(await buscarEstadoDaSessao()), [])
  useCarregarSessaoAoMontar(definirEstado)
  useRevalidarAoVoltar(definirEstado)
  return { estado, recarregar, ...useEntrarESair(definirEstado) }
}
