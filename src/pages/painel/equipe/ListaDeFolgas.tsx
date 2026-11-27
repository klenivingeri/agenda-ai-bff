import { Plus, Trash2 } from 'lucide-react'
import { LIMITES_EQUIPE, type FolgaDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { removerDaLista, substituirNaLista } from '../servicos/camposDoServico.ts'

interface ListaDeFolgasProps {
  folgas: readonly FolgaDto[]
  aoMudar: (folgas: FolgaDto[]) => void
}

interface LinhaDaFolgaProps {
  folga: FolgaDto
  posicao: number
  aoMudar: (folga: FolgaDto) => void
  aoRemover: () => void
}

function LinhaDaFolga({ folga, posicao, aoMudar, aoRemover }: LinhaDaFolgaProps) {
  return (
    <li className="flex items-end gap-2">
      <CampoDeTexto className="flex-none" rotulo={`Folga ${posicao}: dia`} type="date" value={folga.data} onChange={(e) => aoMudar({ ...folga, data: e.target.value })} />
      <CampoDeTexto className="min-w-0 flex-1" rotulo="Motivo" maxLength={LIMITES_EQUIPE.motivoFolga} value={folga.motivo} onChange={(e) => aoMudar({ ...folga, motivo: e.target.value })} />
      <Button variante="fantasma" tamanho="icone" aria-label={`Remover folga ${posicao}`} onClick={aoRemover}>
        <Trash2 aria-hidden="true" className="h-4 w-4 text-danger" />
      </Button>
    </li>
  )
}

/** Dias de folga avulsos (feriado, férias). A folga fixa da semana fica no horário semanal. */
export function ListaDeFolgas({ folgas, aoMudar }: ListaDeFolgasProps) {
  return (
    <div className="space-y-3">
      {folgas.length === 0 && <p className="text-sm text-neutro-500">Nenhuma folga marcada.</p>}
      <ul className="space-y-2">
        {folgas.map((folga, indice) => (
          <LinhaDaFolga key={indice} folga={folga} posicao={indice + 1} aoMudar={(nova) => aoMudar(substituirNaLista(folgas, indice, nova))} aoRemover={() => aoMudar(removerDaLista(folgas, indice))} />
        ))}
      </ul>
      <Button variante="secundario" disabled={folgas.length >= LIMITES_EQUIPE.folgas} onClick={() => aoMudar([...folgas, { data: '', motivo: '' }])}>
        <Plus aria-hidden="true" className="h-4 w-4" /> Adicionar folga
      </Button>
    </div>
  )
}
