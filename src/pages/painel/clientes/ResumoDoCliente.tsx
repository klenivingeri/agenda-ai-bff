import type { ResumoDoClienteDto } from '../../../../shared/clientes.ts'

/** Totais do cliente (todos os status): agendamentos, concluídos, faltas e cancelados. */
export function ResumoDoCliente({ resumo }: { resumo: ResumoDoClienteDto }) {
  const itens: [string, number][] = [['Agendamentos', resumo.total], ['Concluídos', resumo.concluidos], ['Faltas', resumo.faltas], ['Cancelados', resumo.cancelados]]
  return (
    <dl className="grid grid-cols-4 gap-2 text-center">
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo} className="rounded-lg bg-neutro-100 px-1 py-2">
          <dd className="text-lg font-bold text-text-default">{valor}</dd>
          <dt className="text-xs text-neutro-500">{rotulo}</dt>
        </div>
      ))}
    </dl>
  )
}
