import { Scissors } from 'lucide-react'
import type { CategoriaAdminDto, ServicoAdminDto } from '../../../../shared/contracts.ts'
import { Badge } from '@/components/ui/Badge.tsx'
import { Button } from '@/components/ui/Button.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { LinhaDoCatalogo } from './LinhaDoCatalogo.tsx'

interface ListaDeServicosProps {
  categorias: readonly CategoriaAdminDto[]
  servicos: readonly ServicoAdminDto[]
  aoEditar: (servico: ServicoAdminDto) => void
  aoCriar: () => void
  aoIrParaCategorias: () => void
}

function descreverServico(servico: ServicoAdminDto): string {
  const partes = [formatarPreco(servico.preco), formatarDuracao(servico.duracaoBaseMin)]
  if (servico.subcategoria) partes.push(servico.subcategoria)
  return partes.join(' · ')
}

function SelosDoServico({ servico }: { servico: ServicoAdminDto }) {
  return (
    <>
      {!servico.ativo && <Badge>Inativo</Badge>}
      {servico.perguntas.length > 0 && <Badge variante="marca">Com perguntas</Badge>}
    </>
  )
}

interface GrupoProps {
  categoria: CategoriaAdminDto
  servicos: readonly ServicoAdminDto[]
  aoEditar: (servico: ServicoAdminDto) => void
}

function GrupoDeServicos({ categoria, servicos, aoEditar }: GrupoProps) {
  return (
    <section className="space-y-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutro-500">{categoria.ativa ? categoria.nome : `${categoria.nome} (inativa)`}</h2>
      <ul className="space-y-2">
        {servicos.map((servico) => (
          <LinhaDoCatalogo key={servico.id} titulo={servico.nome} detalhes={descreverServico(servico)} selos={<SelosDoServico servico={servico} />} aoEditar={() => aoEditar(servico)} />
        ))}
      </ul>
    </section>
  )
}

function SemServicos({ temCategoria, aoCriar, aoIrParaCategorias }: Pick<ListaDeServicosProps, 'aoCriar' | 'aoIrParaCategorias'> & { temCategoria: boolean }) {
  const acao = temCategoria ? <Button onClick={aoCriar}>Criar serviço</Button> : <Button onClick={aoIrParaCategorias}>Ir para Categorias</Button>
  const descricao = temCategoria ? 'Cadastre o primeiro serviço que o cliente poderá escolher.' : 'Todo serviço pertence a uma categoria. Crie uma categoria primeiro.'
  return <EmptyState icone={Scissors} titulo="Nenhum serviço ainda" descricao={descricao} acao={acao} />
}

/** Aba Serviços: agrupados por categoria (na ordem das categorias), com inativos e questionários marcados. */
export function ListaDeServicos({ categorias, servicos, aoEditar, aoCriar, aoIrParaCategorias }: ListaDeServicosProps) {
  if (servicos.length === 0) return <SemServicos temCategoria={categorias.length > 0} aoCriar={aoCriar} aoIrParaCategorias={aoIrParaCategorias} />
  return (
    <div className="space-y-5">
      {categorias.map((categoria) => {
        const doGrupo = servicos.filter((servico) => servico.categoriaId === categoria.id)
        return doGrupo.length > 0 && <GrupoDeServicos key={categoria.id} categoria={categoria} servicos={doGrupo} aoEditar={aoEditar} />
      })}
    </div>
  )
}
