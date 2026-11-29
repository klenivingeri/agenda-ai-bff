import { Plus } from 'lucide-react'
import type { CatalogoAdminDto, CategoriaAdminDto, ServicoAdminDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { PillTabs, type AbaDePilula } from '@/components/ui/PillTabs.tsx'
import { ListaDeCategorias } from './ListaDeCategorias.tsx'
import { ListaDeServicos } from './ListaDeServicos.tsx'
import { ModalDeCategoria } from './ModalDeCategoria.tsx'
import { ModalDeServico } from './ModalDeServico.tsx'

const ABAS: readonly AbaDePilula[] = [
  { id: 'categorias', rotulo: 'Categorias' },
  { id: 'servicos', rotulo: 'Serviços' },
]

/** O que está aberto no modal. `item` nulo = criando. */
export type Edicao = { tipo: 'categoria'; item: CategoriaAdminDto | null } | { tipo: 'servico'; item: ServicoAdminDto | null }

interface ModaisProps {
  edicao: Edicao | null
  catalogo: CatalogoAdminDto
  aoFechar: () => void
  aoConcluir: () => Promise<void>
}

function ModaisDoCatalogo({ edicao, catalogo, aoFechar, aoConcluir }: ModaisProps) {
  if (edicao?.tipo === 'categoria') return <ModalDeCategoria categoria={edicao.item} aoFechar={aoFechar} aoConcluir={aoConcluir} />
  if (edicao?.tipo === 'servico') return <ModalDeServico servico={edicao.item} categorias={catalogo.categorias} aoFechar={aoFechar} aoConcluir={aoConcluir} />
  return null
}

interface ListaDaAbaProps {
  aba: string
  catalogo: CatalogoAdminDto
  aoAbrir: (edicao: Edicao) => void
  aoMudarAba: (aba: string) => void
}

function ListaDaAba({ aba, catalogo, aoAbrir, aoMudarAba }: ListaDaAbaProps) {
  const { categorias, servicos } = catalogo
  if (aba === 'categorias') {
    return <ListaDeCategorias categorias={categorias} servicos={servicos} aoCriar={() => aoAbrir({ tipo: 'categoria', item: null })} aoEditar={(item) => aoAbrir({ tipo: 'categoria', item })} />
  }
  return <ListaDeServicos categorias={categorias} servicos={servicos} aoCriar={() => aoAbrir({ tipo: 'servico', item: null })} aoEditar={(item) => aoAbrir({ tipo: 'servico', item })} aoIrParaCategorias={() => aoMudarAba('categorias')} />
}

interface BotaoDeNovoProps {
  aba: string
  semCategorias: boolean
  aoCriar: (edicao: Edicao) => void
}

/** Cria o que a aba lista; fica no cabeçalho da página, ao lado de "Estatísticas". "Novo serviço" fica desligado enquanto não há categoria, porque todo serviço pertence a uma. */
export function BotaoDeNovo({ aba, semCategorias, aoCriar }: BotaoDeNovoProps) {
  const naAbaDeCategorias = aba === 'categorias'
  return (
    <Button disabled={!naAbaDeCategorias && semCategorias} onClick={() => aoCriar({ tipo: naAbaDeCategorias ? 'categoria' : 'servico', item: null })}>
      <Plus aria-hidden="true" className="h-4 w-4" /> {naAbaDeCategorias ? 'Nova categoria' : 'Novo serviço'}
    </Button>
  )
}

interface EditorDoCatalogoProps {
  catalogo: CatalogoAdminDto
  /** Aba aberta e o que está aberto no modal: ficam na página, que também tem o botão de criar. */
  aba: string
  aoMudarAba: (aba: string) => void
  edicao: Edicao | null
  aoEditar: (edicao: Edicao | null) => void
  /** Busca o catálogo de novo; roda depois de salvar, antes de fechar o modal. */
  aoAtualizar: () => Promise<void>
}

/** Abas Categorias e Serviços do painel, com os modais de criar e editar. */
export function EditorDoCatalogo({ catalogo, aba, aoMudarAba, edicao, aoEditar, aoAtualizar }: EditorDoCatalogoProps) {
  const concluir = async () => {
    await aoAtualizar()
    aoEditar(null)
  }

  return (
    <div className="space-y-4">
      <PillTabs abas={ABAS} ativa={aba} aoMudar={aoMudarAba} rotulo="Catálogo" />
      <ListaDaAba aba={aba} catalogo={catalogo} aoAbrir={aoEditar} aoMudarAba={aoMudarAba} />
      <ModaisDoCatalogo edicao={edicao} catalogo={catalogo} aoFechar={() => aoEditar(null)} aoConcluir={concluir} />
    </div>
  )
}
