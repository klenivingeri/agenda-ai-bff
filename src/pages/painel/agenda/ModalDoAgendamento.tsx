import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { STATUS_QUE_OCUPAM_AGENDA, type AcaoDoAgendamento, type AgendamentoPainelDto } from '../../../../shared/contracts.ts'
import { papelPodeAgendarPeloPainel } from '../../../../shared/permissoes.ts'
import { IconeWhatsapp } from '@/components/IconeWhatsapp.tsx'
import { SeloDeContatoVerificado } from '@/components/SeloDeContatoVerificado.tsx'
import { Button, classesDoBotao } from '@/components/ui/Button.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { descreverInstante } from '@/lib/dias.ts'
import { linkDoWhatsapp } from '@/lib/whatsapp.ts'
import { CartaoDoAgendamento } from '@/pages/cliente/agendamento/CartaoDoAgendamento.tsx'
import { agirNoAgendamento } from '@/services/agendaService.ts'
import { useUsuarioLogado } from '@/sessao/sessaoContext.ts'
import { ModalDeAgendamentoDaEquipe } from './ModalDeAgendamentoDaEquipe.tsx'

const ROTULO_DA_ACAO: Record<AcaoDoAgendamento, string> = {
  ACEITAR: 'Aceitar',
  RECUSAR: 'Recusar',
  CONCLUIR: 'Concluir atendimento',
  FALTOU: 'Marcar falta',
  CANCELAR: 'Cancelar agendamento',
}

/** Ações que desfazem ou encerram sem volta: pedem um segundo toque. */
const ACOES_DESTRUTIVAS: readonly AcaoDoAgendamento[] = ['RECUSAR', 'FALTOU', 'CANCELAR']

interface ModalDoAgendamentoProps {
  agendamento: AgendamentoPainelDto
  fuso: string
  aoFechar: () => void
  aoAlterado: () => Promise<void>
}

/** Faz a ação e, quando dá certo, avisa, recarrega a agenda e fecha. Erro (ex.: outra pessoa agiu antes) fica no modal. */
function useAcaoDoAgendamento({ agendamento, aoFechar, aoAlterado }: ModalDoAgendamentoProps) {
  const { mostrar } = useToast()
  const [executando, definirExecutando] = useState<AcaoDoAgendamento | null>(null)
  const [erro, definirErro] = useState<string | null>(null)

  const executar = async (acao: AcaoDoAgendamento): Promise<void> => {
    definirExecutando(acao)
    definirErro(null)
    try {
      await agirNoAgendamento(agendamento.codigo, acao)
      mostrar('sucesso', `${ROTULO_DA_ACAO[acao]}: feito.`)
      await aoAlterado()
      aoFechar()
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.')
      definirExecutando(null)
    }
  }

  return { executando, erro, executar }
}

function ContatoDoCliente({ agendamento }: { agendamento: AgendamentoPainelDto }) {
  const link = linkDoWhatsapp(agendamento.cliente.telefone)

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-neutro-100 p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text-default">{agendamento.cliente.nome}</p>
        <p className="text-xs text-neutro-500">{agendamento.cliente.telefone}</p>
        {agendamento.cliente.verificado && <SeloDeContatoVerificado />}
      </div>
      {link && (
        <a href={link} target="_blank" rel="noreferrer" aria-label="Abrir WhatsApp do cliente" className={classesDoBotao('secundario', 'icone')}>
          <IconeWhatsapp />
        </a>
      )}
    </div>
  )
}

function BotoesDeAcao({ acoes, acao }: { acoes: AcaoDoAgendamento[]; acao: ReturnType<typeof useAcaoDoAgendamento> }) {
  const [confirmando, definirConfirmando] = useState<AcaoDoAgendamento | null>(null)
  if (acoes.length === 0) return <p className="text-sm text-neutro-500">Sem ações disponíveis para o seu perfil neste agendamento.</p>
  const clicar = (item: AcaoDoAgendamento) => (ACOES_DESTRUTIVAS.includes(item) && confirmando !== item ? definirConfirmando(item) : void acao.executar(item))

  return (
    <div className="grid gap-2">
      {acoes.map((item) => (
        <Button key={item} variante={ACOES_DESTRUTIVAS.includes(item) ? 'perigo' : 'primario'} carregando={acao.executando === item} onClick={() => clicar(item)}>
          {confirmando === item ? `Toque de novo para ${ROTULO_DA_ACAO[item].toLowerCase()}` : ROTULO_DA_ACAO[item]}
        </Button>
      ))}
    </div>
  )
}

/** Admin e gerente editam o que ainda ocupa a agenda e tem uma pessoa só (o que o formulário da equipe cobre). */
function BotaoEditar({ agendamento, aoEditar }: { agendamento: AgendamentoPainelDto; aoEditar: () => void }) {
  const { papel } = useUsuarioLogado()
  if (!papelPodeAgendarPeloPainel(papel) || !STATUS_QUE_OCUPAM_AGENDA.includes(agendamento.status) || agendamento.blocos.length !== 1) return null
  return (
    <Button variante="fantasma" tamanho="icone" aria-label="Editar agendamento" onClick={aoEditar}>
      <Pencil aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}

/** Detalhe do agendamento para a equipe: cliente, serviços e as ações que o BFF liberou para este usuário. */
export function ModalDoAgendamento(props: ModalDoAgendamentoProps) {
  const { agendamento, fuso, aoFechar, aoAlterado } = props
  const [editando, definirEditando] = useState(false)
  const acao = useAcaoDoAgendamento(props)
  if (editando) return <ModalDeAgendamentoDaEquipe data="" edicao={{ agendamento, fuso }} aoFechar={() => definirEditando(false)} aoCriar={async () => { await aoAlterado(); aoFechar() }} />

  return (
    <Modal deCima titulo="Agendamento" acoes={<BotaoEditar agendamento={agendamento} aoEditar={() => definirEditando(true)} />} aoFechar={aoFechar}>
      <div className="space-y-3">
        <ContatoDoCliente agendamento={agendamento} />
        <CartaoDoAgendamento agendamento={agendamento} fuso={fuso} />
        <p className="text-xs text-neutro-500">Agendado em {descreverInstante(agendamento.criadoEm, fuso)}</p>
        <MensagemDeErro mensagem={acao.erro} />
        <BotoesDeAcao acoes={agendamento.acoes} acao={acao} />
      </div>
    </Modal>
  )
}
