import { LIMITES_CATALOGO, type CategoriaAdminDto } from '../../../../shared/contracts.ts'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import type { CamposDoServico } from './camposDoServico.ts'

interface CamposBasicosProps {
  campos: CamposDoServico
  categorias: readonly CategoriaAdminDto[]
  aoMudar: (parcial: Partial<CamposDoServico>) => void
}

/** Subcategoria só aparece quando a categoria escolhida tem alguma. */
function SeletorDeSubcategoria({ campos, categorias, aoMudar }: CamposBasicosProps) {
  const subcategorias = categorias.find((categoria) => categoria.id === campos.categoriaId)?.subcategorias ?? []
  if (subcategorias.length === 0) return null
  return (
    <CampoDeSelecao rotulo="Subcategoria" value={campos.subcategoria} onChange={(e) => aoMudar({ subcategoria: e.target.value })}>
      <option value="">Sem subcategoria</option>
      {subcategorias.map((nome) => (
        <option key={nome} value={nome}>
          {nome}
        </option>
      ))}
    </CampoDeSelecao>
  )
}

function PrecoEDuracao({ campos, aoMudar }: Pick<CamposBasicosProps, 'campos' | 'aoMudar'>) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <CampoDeTexto rotulo="Preço (R$)" inputMode="decimal" required value={campos.preco} onChange={(e) => aoMudar({ preco: e.target.value })} />
      <CampoDeTexto rotulo="Duração (min)" inputMode="numeric" required value={campos.duracaoBaseMin} onChange={(e) => aoMudar({ duracaoBaseMin: e.target.value })} />
    </div>
  )
}

/** Nome, categoria, subcategoria, descrição, preço e duração base do serviço. */
export function CamposBasicosDoServico({ campos, categorias, aoMudar }: CamposBasicosProps) {
  const trocarCategoria = (categoriaId: string) => aoMudar({ categoriaId, subcategoria: '' })

  return (
    <>
      <CampoDeTexto rotulo="Nome" required maxLength={LIMITES_CATALOGO.nomeServico} value={campos.nome} onChange={(e) => aoMudar({ nome: e.target.value })} />
      <CampoDeSelecao rotulo="Categoria" required value={campos.categoriaId} onChange={(e) => trocarCategoria(e.target.value)}>
        {categorias.map((categoria) => (
          <option key={categoria.id} value={categoria.id}>
            {categoria.ativa ? categoria.nome : `${categoria.nome} (inativa)`}
          </option>
        ))}
      </CampoDeSelecao>
      <SeletorDeSubcategoria campos={campos} categorias={categorias} aoMudar={aoMudar} />
      <CampoDeTexto rotulo="Descrição" maxLength={LIMITES_CATALOGO.descricaoServico} value={campos.descricao} onChange={(e) => aoMudar({ descricao: e.target.value })} />
      <PrecoEDuracao campos={campos} aoMudar={aoMudar} />
    </>
  )
}
