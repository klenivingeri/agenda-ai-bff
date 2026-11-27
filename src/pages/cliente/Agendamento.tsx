import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import type { AgendamentoDto } from '../../../shared/contracts.ts'
import { Button, classesDoBotao } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { useRecurso } from '@/hooks/useRecurso.ts'
import { lerContato } from '@/lib/clienteDoNavegador.ts'
import { linkDoWhatsapp } from '@/lib/whatsapp.ts'
import { ErroDeApi } from '@/services/apiClient.ts'
import { buscarAgendamento, cancelarAgendamento } from '@/services/agendamentoService.ts'
import { storage } from '@/services/storageService.ts'
import { useSite } from '@/site/siteContext.ts'
import { AvisoDoWhatsapp } from './agendamento/AvisoDoWhatsapp.tsx'
import { AvisoDeNotificacoes } from '@/components/AvisoDeNotificacoes.tsx'
import { ConviteDeInstalacao } from '@/components/ConviteDeInstalacao.tsx'
import { ConviteParaEntrar } from './agendamento/ConviteParaEntrar.tsx'
import { CartaoDoAgendamento } from './agendamento/CartaoDoAgendamento.tsx'
import { MapaDoEndereco } from './agendamento/MapaDoEndereco.tsx'
import { ModalDeCancelamento } from './agendamento/ModalDeCancelamento.tsx'
import { estaAtivo, precisaDoWhatsapp, textoDoWhatsapp } from './agendamento/statusDoAgendamento.ts'

/** 404 vira `null` (tela "não encontrado"); qualquer outra falha segue como erro com "Tentar de novo". */
async function buscarOuNulo(codigo: string): Promise<AgendamentoDto | null> {
  try {
    return await buscarAgendamento(codigo)
  } catch (erro) {
    if (erro instanceof ErroDeApi && erro.status === 404) return null
    throw erro
  }
}

interface DetalheProps {
  agendamento: AgendamentoDto
  aoCancelado: () => Promise<void>
}

/** Cancelar com confirmação: abre o modal, cancela no servidor, avisa e recarrega o status. */
function useCancelamento(codigo: string, aoCancelado: () => Promise<void>) {
  const { mostrar } = useToast()
  const [aberto, definirAberto] = useState(false)

  const confirmar = async (): Promise<void> => {
    await cancelarAgendamento(codigo)
    definirAberto(false)
    mostrar('sucesso', 'Agendamento cancelado.')
    await aoCancelado()
  }

  return { aberto, abrir: () => definirAberto(true), fechar: () => definirAberto(false), confirmar }
}

function DetalheDoAgendamento({ agendamento, aoCancelado }: DetalheProps) {
  const { fusoHorario: fuso, whatsappBarbearia, enderecoBarbearia } = useSite().site.configuracao
  const cancelamento = useCancelamento(agendamento.codigo, aoCancelado)
  const link = linkDoWhatsapp(whatsappBarbearia, textoDoWhatsapp(agendamento, fuso, lerContato(storage)?.nome ?? null))
  const botaoDeCancelar = <Button variante="secundario" className="w-full" onClick={cancelamento.abrir}>Cancelar agendamento</Button>

  return (
    <div className="mx-auto max-w-xl space-y-4">
      {precisaDoWhatsapp(agendamento) && <AvisoDoWhatsapp link={link} />}
      <CartaoDoAgendamento agendamento={agendamento} fuso={fuso} acoes={estaAtivo(agendamento) && botaoDeCancelar} />
      <MapaDoEndereco endereco={enderecoBarbearia} />
      {estaAtivo(agendamento) && <AvisoDeNotificacoes />}
      <ConviteParaEntrar />
      <ConviteDeInstalacao />
      <Link to="/meus-agendamentos" className={classesDoBotao('fantasma', 'normal', 'w-full')}>Meus agendamentos</Link>
      {cancelamento.aberto && <ModalDeCancelamento aoConfirmar={cancelamento.confirmar} aoFechar={cancelamento.fechar} />}
    </div>
  )
}

/** Status do agendamento (docs/explore.md, 8.3): selo, aviso do WhatsApp na primeira vez e cancelamento. Só abre no navegador de quem agendou. */
export function Agendamento() {
  const { codigo = '' } = useParams()
  const buscar = useCallback(() => buscarOuNulo(codigo), [codigo])
  const { estado, recarregar, tentarDeNovo } = useRecurso(buscar)

  return (
    <>
      <PageHeader titulo="Seu agendamento" />
      {estado.situacao === 'carregando' && <Skeleton className="mx-auto h-64 max-w-xl" />}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && estado.dados === null && (
        <EmptyState icone={SearchX} titulo="Agendamento não encontrado" descricao="Confira o código ou abra este link no mesmo navegador em que você agendou." acao={<Link to="/" className={classesDoBotao()}>Ir para a Home</Link>} />
      )}
      {estado.situacao === 'pronto' && estado.dados !== null && <DetalheDoAgendamento agendamento={estado.dados} aoCancelado={recarregar} />}
    </>
  )
}
