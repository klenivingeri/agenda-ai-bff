import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { PillTabs, type AbaDePilula } from '@/components/ui/PillTabs.tsx'
import type { VisaoDaFrequencia } from '@/lib/frequenciaDeServicos.ts'

const ROTULO_DA_VISAO: Record<VisaoDaFrequencia, string> = { dia: 'Dia', semana: 'Semana', mes: 'Mês', ano: 'Ano' }

interface SeletorDoPeriodoProps {
  /** Visões que a tela oferece, na ordem das abas. */
  visoes: readonly VisaoDaFrequencia[]
  visao: VisaoDaFrequencia
  titulo: string
  podeVoltar: boolean
  podeAvancar: boolean
  aoMudarVisao: (visao: VisaoDaFrequencia) => void
  aoMover: (passo: -1 | 1) => void
}

/** Escolhe o tamanho do período e anda entre eles. Tudo na tela (pizza, frequência e ranking) segue essa escolha. */
export function SeletorDoPeriodo({ visoes, visao, titulo, podeVoltar, podeAvancar, aoMudarVisao, aoMover }: SeletorDoPeriodoProps) {
  const abas: AbaDePilula[] = visoes.map((id) => ({ id, rotulo: ROTULO_DA_VISAO[id] }))
  return (
    <div className="space-y-2">
      <PillTabs abas={abas} ativa={visao} aoMudar={(id) => aoMudarVisao(id as VisaoDaFrequencia)} rotulo="Período das estatísticas" />
      <div className="flex items-center justify-between">
        <Button variante="fantasma" tamanho="icone" aria-label="Período anterior" disabled={!podeVoltar} onClick={() => aoMover(-1)}>
          <ChevronLeft aria-hidden="true" className="h-5 w-5" />
        </Button>
        <span className="text-sm font-semibold capitalize text-text-default">{titulo}</span>
        <Button variante="fantasma" tamanho="icone" aria-label="Próximo período" disabled={!podeAvancar} onClick={() => aoMover(1)}>
          <ChevronRight aria-hidden="true" className="h-5 w-5" />
        </Button>
      </div>
    </div>
  )
}
