import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { LoginGooglePedidoDto } from '../../shared/contracts.ts'
import { entrarNoPainel, sairDoPainel } from '@/services/autenticacaoService.ts'
import { buscarEstadoDaSessao } from './buscarEstadoDaSessao.ts'
import type { EstadoDaSessao } from './estadoDaSessao.ts'
import type { ContextoDaSessao } from './sessaoContext.ts'

type DefinirEstado = Dispatch<SetStateAction<EstadoDaSessao>>
/** Aplica o resultado de uma consulta de sessão (`null` = ignorar o resultado). */
type Aplicar = (consulta: Promise<EstadoDaSessao | null>) => Promise<void>

/** Consulta a sessão ao montar. O `ativo` evita atualizar o estado de um componente que já saiu (e o efeito duplo do StrictMode). */
function useCarregarSessaoAoMontar(aplicar: Aplicar): void {
  useEffect(() => {
    void aplicar(buscarEstadoDaSessao())
  }, [aplicar])
}

/** Trocar de aba e voltar em seguida não precisa perguntar de novo ao servidor (cada pergunta lê a equipe no banco). */
const INTERVALO_MINIMO_DA_REVALIDACAO_MS = 60_000

/**
 * Ao voltar para a aba, confere se a sessão ainda vale: quem deixou o painel aberto e voltou depois do vencimento vai ao login.
 * Só a falta de sessão derruba a tela; sem conexão ou erro do servidor, o usuário segue com o que já tem.
 * Confere no máximo uma vez por minuto.
 */
function useRevalidarAoVoltar(aplicar: Aplicar): void {
  const ultimaConferencia = useRef(0)
  useEffect(() => {
    ultimaConferencia.current = Date.now()
    const aoMudarVisibilidade = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - ultimaConferencia.current < INTERVALO_MINIMO_DA_REVALIDACAO_MS) return
      ultimaConferencia.current = Date.now()
      void aplicar(buscarEstadoDaSessao().then((estado) => (estado.situacao === 'erro' ? null : estado)))
    }
    document.addEventListener('visibilitychange', aoMudarVisibilidade)
    return () => document.removeEventListener('visibilitychange', aoMudarVisibilidade)
  }, [aplicar])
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

/**
 * Entregue o estado ao React só se nada mudou a sessão desde que a consulta começou. Sem isso, a consulta disparada ao voltar do
 * popup do Google (antes do login terminar) chega depois do `entrar` com "anônimo" e desfaz o login: a tela só sai do lugar no F5.
 * Toda escrita (consulta atual, entrar, sair) avança a versão e invalida as consultas que ainda estavam em voo.
 */
function useEstadoSemRespostaAtrasada(): [EstadoDaSessao, DefinirEstado, Aplicar] {
  const [estado, definirBruto] = useState<EstadoDaSessao>({ situacao: 'carregando' })
  const versao = useRef(0)
  const definirEstado = useCallback<DefinirEstado>((novo) => {
    versao.current += 1
    definirBruto(novo)
  }, [])
  const aplicar = useCallback<Aplicar>(async (consulta) => {
    const inicial = versao.current
    const resultado = await consulta
    if (resultado && versao.current === inicial) definirEstado(resultado)
  }, [definirEstado])
  return [estado, definirEstado, aplicar]
}

/** Mantém o estado da sessão do painel: carrega na abertura, entra, sai e revalida. */
export function useGerenciarSessao(): ContextoDaSessao {
  const [estado, definirEstado, aplicar] = useEstadoSemRespostaAtrasada()
  const recarregar = useCallback(() => aplicar(buscarEstadoDaSessao()), [aplicar])
  useCarregarSessaoAoMontar(aplicar)
  useRevalidarAoVoltar(aplicar)
  return { estado, recarregar, ...useEntrarESair(definirEstado) }
}
