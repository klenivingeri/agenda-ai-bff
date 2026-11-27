import { PLANOS_DA_ASSINATURA } from '../../../../shared/assinatura.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { useToast } from '@/components/ui/toastContext.ts'
import { cancelarSolicitacaoDePlano, solicitarPlano } from '@/services/assinaturaService.ts'
import { useComSessaoVencida } from '@/sessao/useComSessaoVencida.ts'

interface Props {
  /** Funcionários liberados no plano de hoje (0 = Simples). */
  atual: number
  /** Funcionários ativos agora (fora o admin): para descer de plano, têm de ser iguais aos do plano pedido. */
  ativos: number
  /** Plano já pedido e à espera do dono, em funcionários liberados; `null` sem pedido. */
  solicitado: number | null
  /** Data (dd/mm/aaaa) em que a fatura vira e um downgrade passa a valer; `null` sem assinatura. */
  viradaDaFatura: string | null
  /** Recarrega a página depois de um pedido. */
  aoMudar: () => void
  aoFechar: () => void
}

/** Roda a chamada ao BFF, avisa o resultado e fecha o modal; quem troca o plano é o dono do sistema. */
function useAcaoDePlano(mensagem: string, aoMudar: () => void, aoFechar: () => void): (chamada: () => Promise<unknown>) => Promise<void> {
  const toast = useToast()
  const comSessao = useComSessaoVencida()
  return async (chamada) => {
    try {
      await comSessao(chamada)
      toast.mostrar('sucesso', mensagem)
      aoMudar()
      aoFechar()
    } catch (erro) {
      toast.mostrar('erro', erro instanceof Error ? erro.message : String(erro))
    }
  }
}

interface SituacaoProps {
  funcionarios: number
  atual: number
  ativos: number
  solicitado: number | null
  aoSolicitar: () => void
  aoCancelar: () => void
}

function Situacao({ funcionarios, atual, ativos, solicitado, aoSolicitar, aoCancelar }: SituacaoProps) {
  if (funcionarios === atual) return <Badge variante="marca">Atual</Badge>
  if (funcionarios === solicitado) return <span className="flex items-center gap-2"><Badge variante="alerta">Pedido enviado</Badge><Button variante="secundario" onClick={aoCancelar}>Cancelar</Button></span>
  if (funcionarios < atual && ativos !== funcionarios) return <span className="text-right text-sm text-neutro-500">Precisa de {funcionarios} funcionário(s) ativo(s) (hoje {ativos})</span>
  return <Button variante="secundario" onClick={aoSolicitar}>Solicitar</Button>
}

/** Quando cada troca vale; com pedido de descida em andamento, lembra que ativar funcionário fica travado. */
function Avisos({ descendo, viradaDaFatura }: { descendo: boolean; viradaDaFatura: string | null }) {
  return (
    <div className="mt-3 space-y-2 text-sm text-neutro-500">
      <p>Subir de plano vale assim que o suporte aprovar, e você paga só a diferença. Descer de plano vale só quando a fatura virar{viradaDaFatura ? `, em ${viradaDaFatura}` : ''}; o mês já pago segue no plano atual.</p>
      {descendo && <p>Com um pedido para descer de plano em andamento, não dá para ativar funcionários. Cancele o pedido para voltar a ativar.</p>}
    </div>
  )
}

/** Os 4 planos com o total de usuários de cada um (admin + funcionários). Dá para pedir qualquer plano diferente do atual; descer exige ter exatamente os funcionários ativos do plano pedido. */
export function ModalDePlanos({ atual, ativos, solicitado, viradaDaFatura, aoMudar, aoFechar }: Props) {
  const pedir = useAcaoDePlano('Pedido enviado. O suporte vai liberar o novo plano.', aoMudar, aoFechar)
  const cancelar = useAcaoDePlano('Pedido cancelado.', aoMudar, aoFechar)
  return (
    <Modal titulo="Planos" aoFechar={aoFechar}>
      <ul className="divide-y divide-neutro-200">
        {PLANOS_DA_ASSINATURA.map(({ funcionarios, nome }) => (
          <li key={funcionarios} className="flex items-center justify-between gap-3 py-3">
            <span>
              <span className="font-medium">{nome}</span>
              <span className="ml-2 text-sm text-neutro-500">até {funcionarios + 1} {funcionarios === 0 ? 'usuário' : 'usuários'}</span>
            </span>
            <Situacao funcionarios={funcionarios} atual={atual} ativos={ativos} solicitado={solicitado} aoSolicitar={() => void pedir(() => solicitarPlano(funcionarios))} aoCancelar={() => void cancelar(cancelarSolicitacaoDePlano)} />
          </li>
        ))}
      </ul>
      <Avisos descendo={solicitado !== null && solicitado < atual} viradaDaFatura={viradaDaFatura} />
    </Modal>
  )
}
