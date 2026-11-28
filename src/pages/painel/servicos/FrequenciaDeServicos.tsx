import { Card } from '@/components/ui/Card.tsx'
import { cn } from '@/lib/cn.ts'
import type { BarraDaFrequencia } from '@/lib/frequenciaDeServicos.ts'

function Barra({ barra, maximo }: { barra: BarraDaFrequencia; maximo: number }) {
  const altura = Math.max(4, (barra.quantidade / maximo) * 100)
  return (
    <div className="flex h-full min-w-7 flex-1 flex-col items-center justify-end" title={`${barra.rotulo}: ${barra.quantidade} atendimentos`}>
      <span className="mb-1 text-[0.625rem] font-bold text-neutro-500">{barra.quantidade > 0 ? barra.quantidade : ''}</span>
      <div className={cn('w-full rounded-t-md', barra.atual ? 'bg-brand-default' : 'bg-neutro-300', barra.quantidade === 0 && 'opacity-40')} style={{ height: `${altura}%` }} />
      <span className={cn('mt-2 whitespace-nowrap text-[0.625rem] font-medium', barra.atual ? 'text-brand-default' : 'text-neutro-500')}>{barra.rotulo}</span>
    </div>
  )
}

/** Atendimentos concluídos em cada dia (semana e mês) ou mês (ano) do período escolhido. */
export function FrequenciaDeServicos({ barras }: { barras: readonly BarraDaFrequencia[] }) {
  const maximo = Math.max(1, ...barras.map((barra) => barra.quantidade))
  return (
    <Card>
      <div className="flex h-40 items-end gap-1 overflow-x-auto pb-1">
        {barras.map((barra) => (
          <Barra key={barra.chave} barra={barra} maximo={maximo} />
        ))}
      </div>
    </Card>
  )
}
