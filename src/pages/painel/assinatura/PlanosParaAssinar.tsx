import { useState, type ReactNode } from 'react'
import { FUNCIONARIOS_ILIMITADOS } from '../../../../shared/assinatura.ts'
import type { PlanoParaAssinarDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { MensagemDeErro } from '@/components/ui/MensagemDeErro.tsx'
import { centavosParaReais } from '@/lib/assinatura.ts'
import { formatarPreco } from '@/lib/formatacao.ts'
import { iniciarAssinatura } from '@/services/assinaturaService.ts'

interface Props {
  planos: PlanoParaAssinarDto[]
  /** Funcionários liberados no plano pago agora; `null` sem assinatura do Mercado Pago ativa. */
  planoPago: number | null
  /** Funcionários ativos agora (fora o admin): não dá para trocar para um plano com menos vagas que isso. */
  ativos: number
  /** Chamado quando a troca de plano já valeu (sem checkout novo): a página recarrega os dados. */
  aoTrocar: () => void
}

const descreverUsuarios = (funcionarios: number): string => (funcionarios >= FUNCIONARIOS_ILIMITADOS ? 'de 5 a 10 pessoas' : `até ${funcionarios + 1} ${funcionarios === 0 ? 'pessoa' : 'pessoas'}`)

interface AcaoProps {
  plano: PlanoParaAssinarDto
  planoPago: number | null
  ativos: number
  ocupado: boolean
  aoEscolher: (funcionarios: number) => void
}

/** O que fica à direita do plano: o selo do plano pago, o motivo de não poder, ou o botão que assina (checkout do Mercado Pago) ou troca de plano. */
function Acao({ plano, planoPago, ativos, ocupado, aoEscolher }: AcaoProps) {
  if (plano.funcionarios === planoPago) return <Badge variante="marca">Plano atual</Badge>
  if (plano.funcionarios < ativos) return <span className="text-right text-sm text-neutro-500">Desative funcionários para usar este plano (hoje {ativos})</span>
  return <Button variante="secundario" carregando={ocupado} onClick={() => aoEscolher(plano.funcionarios)}>{planoPago === null ? 'Assinar' : 'Trocar'}</Button>
}

/** Pede o plano ao servidor: com checkout novo vai para o Mercado Pago; sem ele, a assinatura já trocou de valor e a página recarrega. */
function useEscolhaDePlano(aoTrocar: () => void) {
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const escolher = async (funcionarios: number) => {
    setEscolhido(funcionarios)
    setErro(null)
    try {
      const { checkoutUrl } = await iniciarAssinatura(funcionarios)
      if (checkoutUrl) return window.location.assign(checkoutUrl)
      aoTrocar()
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível iniciar a assinatura. Tente de novo.')
    }
    setEscolhido(null)
  }
  return { escolhido, erro, escolher }
}

/** Nome, quantas pessoas e o valor do plano, com a ação à direita. */
function LinhaDoPlano({ plano, acao }: { plano: PlanoParaAssinarDto; acao: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <span>
        <span className="font-medium">{plano.nome}</span>
        <span className="ml-2 text-sm text-neutro-500">{descreverUsuarios(plano.funcionarios)} · {formatarPreco(centavosParaReais(plano.mensalidadeCentavos))}/mês</span>
      </span>
      {acao}
    </li>
  )
}

/** Os planos mensais, cada um com o botão que leva ao checkout do Mercado Pago. Já assinante, trocar de plano muda o valor da mesma assinatura, sem cobrança dupla. */
export function PlanosParaAssinar({ planos, planoPago, ativos, aoTrocar }: Props) {
  const { escolhido, erro, escolher } = useEscolhaDePlano(aoTrocar)
  return (
    <Card>
      <h2 className="font-semibold uppercase tracking-wide">Planos</h2>
      <ul className="mt-2 divide-y divide-neutro-200">
        {planos.map((plano) => (
          <LinhaDoPlano key={plano.funcionarios} plano={plano} acao={<Acao plano={plano} planoPago={planoPago} ativos={ativos} ocupado={escolhido === plano.funcionarios} aoEscolher={(funcionarios) => void escolher(funcionarios)} />} />
        ))}
      </ul>
      <div className="mt-3"><MensagemDeErro mensagem={erro} /></div>
      <p className="mt-3 text-sm text-neutro-500">A cobrança é mensal e renova sozinha no cartão pelo Mercado Pago. Ao trocar de plano, o novo valor vale a partir da próxima cobrança. Para cancelar, use a sua conta do Mercado Pago.</p>
    </Card>
  )
}
