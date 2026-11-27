import { useState } from 'react'
import { ArrowLeft, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { buscarCatalogoAdmin } from '@/services/catalogoService.ts'
import { EditorDoCatalogo } from './servicos/EditorDoCatalogo.tsx'
import { EstatisticasDeServicos } from './servicos/EstatisticasDeServicos.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

interface BotaoDaVisaoProps {
  nasEstatisticas: boolean
  aoAlternar: () => void
}

/** Leva às estatísticas e, estando nelas, volta ao catálogo. */
function BotaoDaVisao({ nasEstatisticas, aoAlternar }: BotaoDaVisaoProps) {
  const Icone = nasEstatisticas ? ArrowLeft : BarChart3
  return (
    <Button variante="secundario" onClick={aoAlternar}>
      <Icone aria-hidden="true" className="h-4 w-4" /> {nasEstatisticas ? 'Catálogo' : 'Estatísticas'}
    </Button>
  )
}

/** Serviços (docs/explore.md, 2.1): o admin monta o catálogo que o cliente vê, em abas de categorias e serviços, e vê as estatísticas deles. */
export function Servicos() {
  const { estado, recarregar, tentarDeNovo } = useRecursoDoPainel(buscarCatalogoAdmin)
  const [nasEstatisticas, definirNasEstatisticas] = useState(false)
  const descricao = nasEstatisticas ? 'Quais serviços mais saem e com que frequência.' : 'Monte o catálogo que o cliente vê ao agendar.'

  return (
    <>
      <PageHeader titulo="Serviços" descricao={descricao} acoes={<BotaoDaVisao nasEstatisticas={nasEstatisticas} aoAlternar={() => definirNasEstatisticas(!nasEstatisticas)} />} />
      {nasEstatisticas && <EstatisticasDeServicos />}
      {!nasEstatisticas && estado.situacao === 'carregando' && (
        <div className="space-y-2" aria-busy="true" aria-label="Carregando o catálogo">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </div>
      )}
      {!nasEstatisticas && estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {!nasEstatisticas && estado.situacao === 'pronto' && <EditorDoCatalogo catalogo={estado.dados} aoAtualizar={recarregar} />}
    </>
  )
}
