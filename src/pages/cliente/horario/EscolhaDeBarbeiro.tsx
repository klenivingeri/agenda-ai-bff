import type { BarbeiroPublicoDto } from '../../../../shared/contracts.ts'
import { PillTabs } from '@/components/ui/PillTabs.tsx'

const QUALQUER = 'qualquer'

interface EscolhaDeBarbeiroProps {
  barbeiros: BarbeiroPublicoDto[]
  /** `null` = qualquer barbeiro. */
  escolhidoId: string | null
  aoEscolher: (barbeiroId: string | null) => void
}

/** Só aparece quando a barbearia deixa o cliente escolher o barbeiro (docs/explore.md, 2.4). */
export function EscolhaDeBarbeiro({ barbeiros, escolhidoId, aoEscolher }: EscolhaDeBarbeiroProps) {
  const abas = [{ id: QUALQUER, rotulo: 'Disponível' }, ...barbeiros.map(({ id, nome }) => ({ id, rotulo: nome }))]

  return <PillTabs abas={abas} ativa={escolhidoId ?? QUALQUER} aoMudar={(id) => aoEscolher(id === QUALQUER ? null : id)} rotulo="Barbeiro" />
}
