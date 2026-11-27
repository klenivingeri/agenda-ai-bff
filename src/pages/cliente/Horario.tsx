import { useCallback } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { HorarioLivreDto } from '../../../shared/contracts.ts'
import { classesDoBotao } from '@/components/ui/Button.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { motivoDeBloqueio } from '@/lib/pedido/calculo.ts'
import { definirBarbeiro, definirHorario, removerPessoa } from '@/lib/pedido/edicao.ts'
import { buscarHorariosLivres } from '@/services/horariosService.ts'
import { useSite } from '@/site/siteContext.ts'
import { BotaoAdicionarPessoa } from './horario/BotaoAdicionarPessoa.tsx'
import { ConteudoDosHorarios } from './horario/ConteudoDosHorarios.tsx'
import { EscolhaDeBarbeiro } from './horario/EscolhaDeBarbeiro.tsx'
import { ResumoCompacto } from './horario/ResumoCompacto.tsx'
import { ResumoDoPedido } from './pedido/ResumoDoPedido.tsx'
import { usePedido, type PedidoEmAndamento } from './usePedido.ts'

interface HorariosDoPedidoProps {
  pedido: PedidoEmAndamento
  barbeiroId: string | null
}

/** Tocar num horário o guarda no rascunho e segue para finalizar. */
function useAoEscolherHorario({ alterar }: PedidoEmAndamento, barbeiroId: string | null): (horario: HorarioLivreDto) => void {
  const navegar = useNavigate()

  return (horario) => {
    alterar((atual) => definirHorario(atual, { inicio: horario.inicio, hora: horario.hora, barbeiroId }))
    navegar('/finalizar')
  }
}

/** Busca os horários livres para a duração do pedido. Quem usa remonta com `key` ao trocar duração ou barbeiro. */
function HorariosDoPedido({ pedido, barbeiroId }: HorariosDoPedidoProps) {
  const { site } = useSite()
  const { duracaoMin } = pedido.total
  const buscar = useCallback(() => buscarHorariosLivres(duracaoMin, barbeiroId), [duracaoMin, barbeiroId])
  const { estado, tentarDeNovo } = useRecurso(buscar)
  const escolher = useAoEscolherHorario(pedido, barbeiroId)

  return (
    <ConteudoDosHorarios
      estado={estado}
      aoTentarDeNovo={() => void tentarDeNovo()}
      barbeiros={site.barbeiros}
      barbeiroId={barbeiroId}
      escolhido={pedido.rascunho.horario?.inicio ?? null}
      whatsapp={site.configuracao.whatsappBarbearia}
      aoEscolher={escolher}
    />
  )
}

function EscolhaDeHorario({ pedido }: { pedido: PedidoEmAndamento }) {
  const { site } = useSite()
  const escolheBarbeiro = site.configuracao.clienteEscolheBarbeiro && site.barbeiros.length > 0
  const barbeiroId = escolheBarbeiro ? pedido.rascunho.barbeiroId : null
  const trocarBarbeiro = (id: string | null) => pedido.alterar((atual) => definirBarbeiro(atual, id))

  return (
    <div className="min-w-0 flex-1 space-y-4">
      <ResumoCompacto pessoas={pedido.rascunho.pessoas} servicos={pedido.servicos} total={pedido.total} aoRemover={(id) => pedido.alterar((atual) => removerPessoa(atual, id))} />
      <BotaoAdicionarPessoa pedido={pedido} className="w-full lg:hidden" />
      {escolheBarbeiro && <EscolhaDeBarbeiro barbeiros={site.barbeiros} escolhidoId={barbeiroId} aoEscolher={trocarBarbeiro} />}
      <HorariosDoPedido key={`${pedido.total.duracaoMin}|${barbeiroId}`} pedido={pedido} barbeiroId={barbeiroId} />
    </div>
  )
}

function ResumoLateral({ pedido }: { pedido: PedidoEmAndamento }) {
  return (
    <aside aria-label="Resumo do agendamento" className="hidden w-80 flex-none lg:sticky lg:top-20 lg:block">
      <ResumoDoPedido
        pessoas={pedido.rascunho.pessoas}
        servicos={pedido.servicos}
        total={pedido.total}
        aoRemoverPessoa={(id) => pedido.alterar((atual) => removerPessoa(atual, id))}
        acao={
          <div className="space-y-2">
            <BotaoAdicionarPessoa pedido={pedido} className="w-full" />
            <Link to="/" className={classesDoBotao('secundario', 'normal', 'w-full')}>Alterar serviços</Link>
          </div>
        }
      />
    </aside>
  )
}

/**
 * Escolher horário (docs/explore.md, 2.2 e 8.3): barbeiro (se a barbearia deixa), sete dias e os horários livres para a
 * duração total do pedido. Sem serviço escolhido, volta para a Home. Tocar num horário o guarda no rascunho e segue.
 */
export function Horario() {
  const pedido = usePedido()
  if (motivoDeBloqueio(pedido.total) !== null) return <Navigate to="/" replace />

  return (
    <>
      <PageHeader titulo="Escolha o horário" />
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <EscolhaDeHorario pedido={pedido} />
        <ResumoLateral pedido={pedido} />
      </div>
    </>
  )
}
