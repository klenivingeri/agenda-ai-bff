import { FUNCIONARIOS_DO_PLANO_PADRAO, nomeDoPlano } from '../../../../shared/assinatura.ts'
import type { AssinaturaDoPainelDto, AssinaturaDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { centavosParaReais, descreverDataDaAssinatura, descreverViradaDaFatura, periodoCobra, rotuloDoPeriodo, situacaoDaAssinatura } from '@/lib/assinatura.ts'
import { formatarPreco } from '@/lib/formatacao.ts'
import { ChavePix } from './ChavePix.tsx'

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

/** Usuários em uso sobre o total do plano, contando o admin: Simples é "1/1"; no plano de 1 funcionário, "1/2" e depois "2/2" quando ele entra. */
const textoDosUsuarios = (emUso: number, funcionariosLiberados: number): string => `${emUso}/${funcionariosLiberados + 1}`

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
  return (
    <Card>
      <h2 className="font-semibold uppercase tracking-wide">Valores</h2>
      <dl className="mt-2 divide-y divide-neutro-200">
        <Linha rotulo="Pagamento" valor={rotuloDoPeriodo(assinatura.periodo)} />
        <Linha rotulo="Vencimento" valor={descreverDataDaAssinatura(assinatura.validaAte)} />
        <Linha rotulo="Mensalidade" valor={reais(assinatura.mensalidadeCentavos)} />
        {periodoCobra(assinatura.periodo) && <Linha rotulo={`Total ${rotuloDoPeriodo(assinatura.periodo).toLowerCase()}`} valor={reais(assinatura.totalDoPeriodoCentavos)} />}
      </dl>
    </Card>
  )
}

/** Pedido em andamento: a subida o dono aplica já (cobrando só a diferença); a descida só vale na virada da fatura, porque o mês corrente já foi pago. */
function AvisoDoPedido({ assinatura, solicitado }: { assinatura: AssinaturaDto; solicitado: number }) {
  const descida = solicitado < (assinatura.funcionariosPermitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO)
  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold uppercase tracking-wide">Plano {nomeDoPlano(solicitado)} solicitado</h2>
        <Badge variante="alerta">Pedido enviado</Badge>
      </div>
      <p className="mt-2 text-sm text-neutro-500">
        {descida ? `Quando a fatura virar, em ${descreverViradaDaFatura(assinatura.validaAte)}, o novo plano será aplicado. Até lá vale o plano atual.` : 'Quando o suporte aprovar, o novo plano passa a valer e você paga só a diferença.'}
      </p>
    </Card>
  )
}

/** Sem assinatura definida pelo dono o plano é o Simples e não há valores a mostrar; a chave Pix aparece sempre. */
export function ResumoDaAssinatura({ dados }: { dados: AssinaturaDoPainelDto }) {
  const { assinatura, chavePix } = dados
  const plano = assinatura?.funcionariosPermitidos ?? FUNCIONARIOS_DO_PLANO_PADRAO
  /** Com a API ainda na versão antiga o campo não vem; os funcionários ativos da assinatura (mais o admin) dão o mesmo número. */
  const usuariosEmUso = dados.usuariosEmUso ?? (assinatura ? assinatura.funcionariosAtivos + 1 : 1)
  return (
    <div className="space-y-4">
      <DetalhesDaAssinatura assinatura={assinatura} usuariosEmUso={usuariosEmUso} plano={plano} />
      {assinatura && dados.planoSolicitado !== null && <AvisoDoPedido assinatura={assinatura} solicitado={dados.planoSolicitado} />}
      {assinatura ? <ValoresDaAssinatura assinatura={assinatura} /> : <Card><p className="text-sm text-neutro-500">A assinatura desta barbearia ainda não foi definida. Fale com o suporte.</p></Card>}
      <ChavePix chave={chavePix} />
    </div>
  )
}
