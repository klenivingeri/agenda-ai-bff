import { Tags } from 'lucide-react'
import type { CategoriaAdminDto, ServicoAdminDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { LinhaDoCatalogo } from './LinhaDoCatalogo.tsx'

interface ListaDeCategoriasProps {
  categorias: readonly CategoriaAdminDto[]
  servicos: readonly ServicoAdminDto[]
  aoEditar: (categoria: CategoriaAdminDto) => void
  aoCriar: () => void
}

function descreverCategoria(categoria: CategoriaAdminDto, servicos: readonly ServicoAdminDto[]): string {
  const quantidade = servicos.filter((servico) => servico.categoriaId === categoria.id).length
  const partes = [quantidade === 1 ? '1 serviço' : `${quantidade} serviços`]
  if (categoria.subcategorias.length > 0) partes.push(categoria.subcategorias.join(', '))
  return partes.join(' · ')
}

/** Aba Categorias: as categorias da Home, em ordem de exibição, com as inativas marcadas. */
export function ListaDeCategorias({ categorias, servicos, aoEditar, aoCriar }: ListaDeCategoriasProps) {
  if (categorias.length === 0) {
    const acao = <Button onClick={aoCriar}>Criar categoria</Button>
    return <EmptyState icone={Tags} titulo="Nenhuma categoria ainda" descricao="Categorias agrupam os serviços na Home (ex.: Cabelo, Barba). Crie a primeira para cadastrar serviços." acao={acao} />
  }
  return (
    <ul className="space-y-2">
      {categorias.map((categoria) => (
        <LinhaDoCatalogo key={categoria.id} titulo={categoria.nome} detalhes={descreverCategoria(categoria, servicos)} selos={!categoria.ativa && <Badge>Inativa</Badge>} aoEditar={() => aoEditar(categoria)} />
      ))}
    </ul>
  )
}
