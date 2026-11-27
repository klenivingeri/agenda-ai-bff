import { useState } from 'react'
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
  naAbaDeCategorias: boolean
  semCategorias: boolean
  aoClicar: () => void
}

/** "Novo serviço" fica desligado enquanto não há categoria, porque todo serviço pertence a uma. */
function BotaoDeNovo({ naAbaDeCategorias, semCategorias, aoClicar }: BotaoDeNovoProps) {
  return (
    <div className="flex justify-end">
      <Button disabled={!naAbaDeCategorias && semCategorias} onClick={aoClicar}>
        <Plus aria-hidden="true" className="h-4 w-4" /> {naAbaDeCategorias ? 'Nova categoria' : 'Novo serviço'}
      </Button>
    </div>
  )
}

interface EditorDoCatalogoProps {
  catalogo: CatalogoAdminDto
  /** Busca o catálogo de novo; roda depois de salvar, antes de fechar o modal. */
  aoAtualizar: () => Promise<void>
}

/** Abas Categorias e Serviços do painel, com os modais de criar e editar. */
export function EditorDoCatalogo({ catalogo, aoAtualizar }: EditorDoCatalogoProps) {
  const [aba, definirAba] = useState('categorias')
  const [edicao, definirEdicao] = useState<Edicao | null>(null)
  const naAbaDeCategorias = aba === 'categorias'
  const concluir = async () => {
    await aoAtualizar()
    definirEdicao(null)
  }

  return (
    <div className="space-y-4">
      <PillTabs abas={ABAS} ativa={aba} aoMudar={definirAba} rotulo="Catálogo" />
      <BotaoDeNovo naAbaDeCategorias={naAbaDeCategorias} semCategorias={catalogo.categorias.length === 0} aoClicar={() => definirEdicao({ tipo: naAbaDeCategorias ? 'categoria' : 'servico', item: null })} />
      <ListaDaAba aba={aba} catalogo={catalogo} aoAbrir={definirEdicao} aoMudarAba={definirAba} />
      <ModaisDoCatalogo edicao={edicao} catalogo={catalogo} aoFechar={() => definirEdicao(null)} aoConcluir={concluir} />
    </div>
  )
}
