import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Card } from '@/components/ui/Card.tsx'
import { classesDoBotao } from '@/components/ui/Button.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { useConta } from '@/conta/contaContext.ts'
import { useVinculoNecessario } from '@/conta/useVinculoNecessario.ts'
import { gravarContato } from '@/lib/clienteDoNavegador.ts'
import { descreverInstante } from '@/lib/dias.ts'
import { motivoDeBloqueio } from '@/lib/pedido/calculo.ts'
import { montarPedidoDeAgendamento } from '@/lib/pedido/paraPedido.ts'
import { rascunhoVazio } from '@/lib/pedido/edicao.ts'
import type { HorarioEscolhido } from '@/lib/pedido/tipos.ts'
import { criarAgendamento } from '@/services/agendamentoService.ts'
import { storage } from '@/services/storageService.ts'
import { useSite } from '@/site/siteContext.ts'
import { FormularioDeContato } from './finalizar/FormularioDeContato.tsx'
import { VinculoComGoogle } from './finalizar/VinculoComGoogle.tsx'
import { ResumoDoPedido } from './pedido/ResumoDoPedido.tsx'
import { usePedido, type PedidoEmAndamento } from './usePedido.ts'

/** Cria o agendamento, limpa o rascunho e abre a tela de status. Erro do servidor (horário ocupado, limite) vira a mensagem do formulário. */
function useConfirmarAgendamento({ rascunho, alterar }: PedidoEmAndamento, aoConcluir: () => void): (nome: string, telefone: string) => Promise<void> {
  const navegar = useNavigate()

  return async (nome, telefone) => {
    const pedido = montarPedidoDeAgendamento(rascunho, nome, telefone)
    if (!pedido) throw new Error('Escolha o horário antes de confirmar.')
    const criado = await criarAgendamento(pedido)
    gravarContato(storage, { nome, telefone })
    // O rascunho vazio faz as guardas de Finalizar redirecionarem para "/"; `aoConcluir` as desliga enquanto a navegação (em transição) termina.
    aoConcluir()
    navegar(`/agendamento/${criado.codigo}`, { replace: true })
    alterar(rascunhoVazio)
  }
}

function ResumoDoHorario({ inicio, barbeiroNome }: { inicio: string; barbeiroNome: string | null }) {
  const { site } = useSite()

  return (
    <Card className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-base font-bold first-letter:uppercase text-text-default">{descreverInstante(inicio, site.configuracao.fusoHorario)}</p>
        <p className="text-sm text-neutro-500">{barbeiroNome ? `com ${barbeiroNome}` : 'Barbeiro disponível'}</p>
      </div>
      <Link to="/horario" className="flex-none text-sm font-semibold text-brand-default underline-offset-2 hover:underline">Alterar</Link>
    </Card>
  )
}

/**
 * Finalizar (docs/explore.md, 8.3): horário escolhido, resumo por pessoa, nome e WhatsApp. Sem serviço volta para a Home,
 * sem horário volta para a escolha de horário. O servidor confere tudo de novo ao criar.
 */
export function Finalizar() {
  const pedido = usePedido()
  const [concluido, definirConcluido] = useState(false)
  if (concluido) return null
  if (motivoDeBloqueio(pedido.total) !== null) return <Navigate to="/" replace />
  if (!pedido.rascunho.horario) return <Navigate to="/horario" replace />

  return (
    <>
      <PageHeader titulo="Finalizar" />
      <ConteudoDeFinalizar pedido={pedido} horario={pedido.rascunho.horario} aoConcluir={() => definirConcluido(true)} />
    </>
  )
}

/** Nome e WhatsApp, preenchidos pela conta quando há login, e o vínculo com o Google acima do "Confirmar" quando o admin o exige. */
function ContatoDoCliente({ aoConfirmar }: { aoConfirmar: (nome: string, telefone: string) => Promise<void> }) {
  const clientIdDoVinculo = useVinculoNecessario()
  const { estado } = useConta()
  const perfil = estado.situacao === 'pronto' ? estado.dados : null
  const vinculo = clientIdDoVinculo ? <VinculoComGoogle clientId={clientIdDoVinculo} /> : undefined

  return (
    <Card>
      <FormularioDeContato aoConfirmar={aoConfirmar} perfil={perfil} vinculo={vinculo} />
    </Card>
  )
}

function ConteudoDeFinalizar({ pedido, horario, aoConcluir }: { pedido: PedidoEmAndamento; horario: HorarioEscolhido; aoConcluir: () => void }) {
  const { site } = useSite()
  const confirmar = useConfirmarAgendamento(pedido, aoConcluir)
  const barbeiro = site.barbeiros.find((candidato) => candidato.id === horario.barbeiroId)
  const alterarServicos = <Link to="/" className={classesDoBotao('secundario', 'normal', 'w-full')}>Alterar serviços</Link>

  return (
    <div className="flex flex-col gap-6 lg:flex-row-reverse lg:items-start">
      <aside aria-label="Resumo do agendamento" className="w-full flex-none lg:sticky lg:top-20 lg:w-80">
        <ResumoDoPedido pessoas={pedido.rascunho.pessoas} servicos={pedido.servicos} total={pedido.total} acao={alterarServicos} />
      </aside>
      <div className="min-w-0 flex-1 space-y-4">
        <ResumoDoHorario inicio={horario.inicio} barbeiroNome={barbeiro?.nome ?? null} />
        <ContatoDoCliente aoConfirmar={confirmar} />
      </div>
    </div>
  )
}
