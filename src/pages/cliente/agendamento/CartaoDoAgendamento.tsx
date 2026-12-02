import type { ReactNode } from 'react'
import type { AgendamentoDto, BlocoDoAgendamentoDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { descreverInstante } from '@/lib/dias.ts'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { useSite } from '@/site/siteContext.ts'
import { APRESENTACAO_DO_STATUS } from './statusDoAgendamento.ts'

function BlocoDaPessoa({ bloco, mostrarNome }: { bloco: BlocoDoAgendamentoDto; mostrarNome: boolean }) {
  return (
    <div>
      {mostrarNome && <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutro-500">{bloco.pessoa}</p>}
      <ul className="space-y-1 text-sm">
        {bloco.servicos.map((servico, posicao) => (
          <li key={`${servico.nome}-${posicao}`} className="flex justify-between gap-3 text-text-default">
            <span className="min-w-0">
              {servico.nome}
              {servico.respostas.length > 0 && <span className="block text-xs text-neutro-500">{servico.respostas.map((resposta) => resposta.opcao).join(' · ')}</span>}
            </span>
            <span className="flex-none text-neutro-600">{formatarPreco(servico.preco)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CabecalhoDoCartao({ agendamento, fuso }: { agendamento: AgendamentoDto; fuso: string }) {
  const { rotulo, variante } = APRESENTACAO_DO_STATUS[agendamento.status]
  const { site } = useSite()
  // Com um barbeiro só, "com Fulano" não diz nada: o nome aparece quando há mais de um.
  const barbeiro = site.barbeiros.length > 1 ? agendamento.blocos[0]?.barbeiroNome : undefined

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variante={variante}>{rotulo}</Badge>
        <span className="text-xs text-neutro-500">Código <strong className="font-semibold text-text-default">{agendamento.codigo}</strong></span>
      </div>
      <div>
        <p className="text-base font-bold first-letter:uppercase text-text-default">{descreverInstante(agendamento.inicio, fuso)}</p>
        {barbeiro && <p className="text-sm text-neutro-500">com {barbeiro}</p>}
      </div>
    </>
  )
}

interface CartaoDoAgendamentoProps {
  agendamento: AgendamentoDto
  fuso: string
  /** Links ou botões do rodapé do cartão. */
  acoes?: ReactNode
}

/** Agendamento em um cartão: status, dia e hora, barbeiro, serviços por pessoa, total e código curto. */
export function CartaoDoAgendamento({ agendamento, fuso, acoes }: CartaoDoAgendamentoProps) {
  return (
    <Card className="space-y-3">
      <CabecalhoDoCartao agendamento={agendamento} fuso={fuso} />
      {agendamento.blocos.map((bloco) => (
        <BlocoDaPessoa key={`${bloco.pessoa}-${bloco.inicio}`} bloco={bloco} mostrarNome={agendamento.blocos.length > 1} />
      ))}
      <div className="flex justify-between border-t border-neutro-200 pt-3 font-semibold text-text-default">
        <span>{formatarDuracao(agendamento.duracaoMin)}</span>
        <span>{formatarPreco(agendamento.preco)}</span>
      </div>
      {acoes}
    </Card>
  )
}
