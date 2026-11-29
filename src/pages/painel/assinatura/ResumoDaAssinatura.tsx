import { FUNCIONARIOS_DO_PLANO_PADRAO, FUNCIONARIOS_ILIMITADOS, nomeDoPlano } from '../../../../shared/assinatura.ts'
import type { AssinaturaDoPainelDto, AssinaturaDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { centavosParaReais, descreverDataDaAssinatura, periodoCobra, rotuloDoPeriodo, situacaoDaAssinatura } from '@/lib/assinatura.ts'
import { formatarPreco } from '@/lib/formatacao.ts'
import { PlanosParaAssinar } from './PlanosParaAssinar.tsx'

const reais = (centavos: number): string => formatarPreco(centavosParaReais(centavos))

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="text-sm text-neutro-500">{rotulo}</dt>
      <dd className="text-right font-medium">{valor}</dd>
    </div>
  )
}

function SeloDaValidade({ validaAte }: { validaAte: string }) {
  const { vencida, diasRestantes } = situacaoDaAssinatura(validaAte, new Date())
  if (vencida) return <Badge variante="perigo">Vencida</Badge>
  if (diasRestantes <= 7) return <Badge variante="alerta">{diasRestantes === 0 ? 'Vence hoje' : `Vence em ${diasRestantes} dia(s)`}</Badge>
  return <Badge variante="sucesso">Em dia</Badge>
}

/** Usuários em uso sobre o total do plano, contando o admin: o plano de 1 pessoa é "1/1"; no de 2, "1/2" e depois "2/2" quando o funcionário entra. O Ilimitado não tem total. */
const textoDosUsuarios = (emUso: number, funcionariosLiberados: number): string => (funcionariosLiberados >= FUNCIONARIOS_ILIMITADOS ? `${emUso}` : `${emUso}/${funcionariosLiberados + 1}`)

function DetalhesDaAssinatura({ assinatura, usuariosEmUso, plano }: { assinatura: AssinaturaDto | null; usuariosEmUso: number; plano: number }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold uppercase tracking-wide">Plano {nomeDoPlano(plano)}</h2>
        {assinatura && <SeloDaValidade validaAte={assinatura.validaAte} />}
      </div>
      <dl className="mt-2 divide-y divide-neutro-200">
        {assinatura && <Linha rotulo="Período" valor={rotuloDoPeriodo(assinatura.periodo)} />}
        <Linha rotulo="Usuários" valor={textoDosUsuarios(usuariosEmUso, plano)} />
      </dl>
    </Card>
  )
}

function ValoresDaAssinatura({ assinatura }: { assinatura: AssinaturaDto }) {
  const paga = periodoCobra(assinatura.periodo)
  return (
    <Card>
      <h2 className="font-semibold uppercase tracking-wide">Pagamento</h2>
      <dl className="mt-2 divide-y divide-neutro-200">
        <Linha rotulo={paga ? 'Pago até' : 'Grátis até'} valor={descreverDataDaAssinatura(assinatura.validaAte)} />
        {paga && <Linha rotulo="Mensalidade" valor={reais(assinatura.mensalidadeCentavos)} />}
        <Linha rotulo="Renovação automática" valor={assinatura.renovacaoAutomatica ? 'Ativa' : 'Desativada'} />
      </dl>
    </Card>
  )
}

/** Sem assinatura definida pelo dono o plano é o de 1 pessoa; os planos para assinar aparecem sempre. */
export function ResumoDaAssinatura({ dados, aoTrocar }: { dados: AssinaturaDoPainelDto; aoTrocar: () => void }) {
  const { assinatura, planos, usuariosEmUso } = dados
  const plano = assinatura?.funcionariosPermitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO
  const planoPago = assinatura?.renovacaoAutomatica ? plano : null
  return (
    <div className="space-y-4">
      <DetalhesDaAssinatura assinatura={assinatura} usuariosEmUso={usuariosEmUso} plano={plano} />
      {assinatura ? <ValoresDaAssinatura assinatura={assinatura} /> : <Card><p className="text-sm text-neutro-500">Esta barbearia ainda não tem assinatura. Escolha um plano abaixo.</p></Card>}
      <PlanosParaAssinar planos={planos} planoPago={planoPago} ativos={usuariosEmUso - 1} aoTrocar={aoTrocar} />
    </div>
  )
}
