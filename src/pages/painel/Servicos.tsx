import { useState } from 'react'
import { BarChart3 } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { buscarCatalogoAdmin } from '@/services/catalogoService.ts'
import { BotaoDeNovo, EditorDoCatalogo, type Edicao } from './servicos/EditorDoCatalogo.tsx'
import { EstatisticasDeServicos } from './servicos/EstatisticasDeServicos.tsx'
import { useRecursoDoPainel } from './useRecursoDoPainel.ts'

/** Abre as estatísticas. Só no computador: no celular o caminho é o menu hambúrguer. De lá não há botão de voltar: o item Serviços do menu leva ao catálogo. */
function BotaoDeEstatisticas({ aoAbrir }: { aoAbrir: () => void }) {
  return (
    <div className="hidden lg:block">
      <Button variante="secundario" onClick={aoAbrir}>
        <BarChart3 aria-hidden="true" className="h-4 w-4" /> Estatísticas
      </Button>
    </div>
  )
}

function CatalogoCarregando() {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Carregando o catálogo">
      <Skeleton />
      <Skeleton />
      <Skeleton />
    </div>
  )
}

/** Serviços (docs/explore.md, 2.1): o admin monta o catálogo que o cliente vê, em abas de categorias e serviços, e vê as estatísticas deles. */
export function Servicos() {
  const { estado, recarregar, tentarDeNovo } = useRecursoDoPainel(buscarCatalogoAdmin)
  const [params, definirParams] = useSearchParams()
  const nasEstatisticas = params.get('visao') === 'estatisticas'
  const [aba, definirAba] = useState('categorias')
  const [edicao, definirEdicao] = useState<Edicao | null>(null)
  const descricao = nasEstatisticas ? 'Quais serviços mais saem e com que frequência.' : 'Monte o catálogo que o cliente vê ao agendar.'
  const novo = estado.situacao === 'pronto' ? <BotaoDeNovo aba={aba} semCategorias={estado.dados.categorias.length === 0} aoCriar={definirEdicao} /> : null
  const acoes = nasEstatisticas ? undefined : <div className="flex items-center gap-2"><BotaoDeEstatisticas aoAbrir={() => definirParams({ visao: 'estatisticas' })} />{novo}</div>

  return (
    <>
      <PageHeader titulo="Serviços" descricao={descricao} acoes={acoes} />
      {nasEstatisticas && <EstatisticasDeServicos />}
      {!nasEstatisticas && estado.situacao === 'carregando' && <CatalogoCarregando />}
      {!nasEstatisticas && estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {!nasEstatisticas && estado.situacao === 'pronto' && <EditorDoCatalogo catalogo={estado.dados} aba={aba} aoMudarAba={definirAba} edicao={edicao} aoEditar={definirEdicao} aoAtualizar={recarregar} />}
    </>
  )
}
