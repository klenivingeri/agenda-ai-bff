import { Store } from 'lucide-react'
import type { ServicoDto } from '../../../shared/contracts.ts'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { descreverFuncionamentoDeHoje } from '@/lib/dias.ts'
import { useSite } from '@/site/siteContext.ts'
import { Apresentacao } from './home/Apresentacao.tsx'
import { AvisoDoSite } from './home/AvisoDoSite.tsx'
import { EtapasDeServicos } from './home/EtapasDeServicos.tsx'
import { ModalDePerguntas } from './home/ModalDePerguntas.tsx'
import { SeletorDePessoas } from './home/SeletorDePessoas.tsx'
import { useSelecaoNaHome, type SelecaoNaHome } from './home/useSelecaoNaHome.ts'
import { BarraDoPedido } from './pedido/BarraDoPedido.tsx'
import { IrParaHorarios } from './pedido/IrParaHorarios.tsx'
import { ResumoDoPedido } from './pedido/ResumoDoPedido.tsx'
import type { PedidoEmAndamento } from './usePedido.ts'

function rolarAteOsServicos(): void {
  document.getElementById('servicos')?.scrollIntoView({ behavior: 'smooth' })
}

function Escolha({ selecao }: { selecao: SelecaoNaHome }) {
  const { site } = useSite()
  const { pedido, pessoa } = selecao

  return (
    <div className="min-w-0 flex-1 space-y-4">
      <SeletorDePessoas
        pessoas={pedido.rascunho.pessoas}
        ativaId={pessoa.id}
        aoSelecionar={selecao.selecionarPessoa}
        aoRemover={selecao.removerUmaPessoa}
      />
      <EtapasDeServicos categorias={site.categorias} itens={pessoa.itens} aoEscolher={selecao.escolher} aoRemover={selecao.remover} />
    </div>
  )
}

/** Resumo fixo à direita, só no computador; no celular e no tablet quem mostra o total é a barra de baixo. */
function ResumoLateral({ pedido }: { pedido: PedidoEmAndamento }) {
  return (
    <aside aria-label="Resumo do agendamento" className="hidden w-80 flex-none lg:sticky lg:top-20 lg:block">
      <ResumoDoPedido pessoas={pedido.rascunho.pessoas} servicos={pedido.servicos} total={pedido.total} acao={<IrParaHorarios total={pedido.total} className="w-full" />} />
    </aside>
  )
}

function PerguntasDoServico({ selecao, servico }: { selecao: SelecaoNaHome; servico: ServicoDto }) {
  const itemAtual = selecao.pessoa.itens.find((item) => item.servicoId === servico.id)

  return <ModalDePerguntas servico={servico} respostasIniciais={itemAtual?.respostas ?? {}} aoConfirmar={selecao.confirmarRespostas} aoFechar={selecao.fecharPerguntas} />
}

function ServicosDaHome({ selecao }: { selecao: SelecaoNaHome }) {
  const { pedido, emPerguntas } = selecao
  const temServico = pedido.total.quantidade > 0

  return (
    <>
      {/* Folga embaixo no celular e no tablet para a barra fixa não cobrir o último serviço. */}
      <div className={`flex flex-col gap-6 lg:flex-row lg:items-start lg:pb-16 ${temServico ? 'pb-36' : 'pb-16'}`}>
        <Escolha selecao={selecao} />
        <ResumoLateral pedido={pedido} />
      </div>
      {/* A barra só aparece depois de escolher o primeiro serviço. */}
      {temServico && <BarraDoPedido total={pedido.total} acao={<IrParaHorarios total={pedido.total} />} />}
      {emPerguntas && <PerguntasDoServico selecao={selecao} servico={emPerguntas} />}
    </>
  )
}

/** Home do cliente (docs/explore.md, 2.2 e 8.3): apresentação, aviso ao entrar e as etapas por categoria com total ao vivo. */
export function Home() {
  const { site, confirmado } = useSite()
  const selecao = useSelecaoNaHome()
  const { funcionamento, fusoHorario } = site.configuracao
  const funcionamentoDeHoje = descreverFuncionamentoDeHoje(funcionamento ?? [], fusoHorario, new Date())

  return (
    <>
      {confirmado && <AvisoDoSite key={site.aviso.mensagem} aviso={site.aviso} />}
      <Apresentacao nome={site.nome} subtitulo={site.aparencia.subtitulo} funcionamentoDeHoje={funcionamentoDeHoje} aoAgendar={rolarAteOsServicos} />
      {site.categorias.length === 0 ? (
        <EmptyState icone={Store} titulo="Serviços indisponíveis no momento" descricao="Volte mais tarde." />
      ) : (
        <ServicosDaHome selecao={selecao} />
      )}
    </>
  )
}
