import { useState } from 'react'
import type { CategoriaDto, ServicoDto } from '../../../../shared/contracts.ts'
import { PillTabs, type AbaDePilula } from '@/components/ui/PillTabs.tsx'
import { agruparPorSubcategoria, type GrupoDeServicos } from '@/lib/pedido/apresentacao.ts'
import type { ItemEscolhido } from '@/lib/pedido/tipos.ts'
import { CartaoDeServico } from './CartaoDeServico.tsx'

interface EtapasDeServicosProps {
  categorias: CategoriaDto[]
  /** Serviços já escolhidos pela pessoa que está sendo atendida na tela. */
  itens: ItemEscolhido[]
  aoEscolher: (servico: ServicoDto) => void
  aoRemover: (servicoId: string) => void
}

function abaDaCategoria(categoria: CategoriaDto, itens: ItemEscolhido[]): AbaDePilula {
  const ids = new Set(categoria.servicos.map((servico) => servico.id))
  const escolhidos = itens.filter((item) => ids.has(item.servicoId)).length
  return { id: categoria.id, rotulo: escolhidos > 0 ? `${categoria.nome} (${escolhidos})` : categoria.nome }
}

type PropsDosCartoes = Omit<EtapasDeServicosProps, 'categorias'>

function GrupoDeCartoes({ grupo, itens, aoEscolher, aoRemover }: PropsDosCartoes & { grupo: GrupoDeServicos }) {
  return (
    <div className="space-y-2">
      {grupo.titulo && <h2 className="pt-2 text-sm font-semibold uppercase tracking-wide text-neutro-500">{grupo.titulo}</h2>}
      {grupo.servicos.map((servico) => (
        <CartaoDeServico
          key={servico.id}
          servico={servico}
          item={itens.find((item) => item.servicoId === servico.id)}
          aoEscolher={() => aoEscolher(servico)}
          aoRemover={() => aoRemover(servico.id)}
        />
      ))}
    </div>
  )
}

/**
 * Etapas por categoria (docs/explore.md, 6.5): uma pílula por categoria, com o número de serviços escolhidos nela.
 * Sem limite por categoria; o único mínimo é um serviço no pedido todo, cobrado no botão de seguir.
 */
export function EtapasDeServicos({ categorias, itens, aoEscolher, aoRemover }: EtapasDeServicosProps) {
  const [ativaId, definirAtivaId] = useState(categorias[0]?.id ?? '')
  const ativa = categorias.find((categoria) => categoria.id === ativaId) ?? categorias[0]

  return (
    <section id="servicos" aria-label="Serviços" className="scroll-mt-20 space-y-3">
      <PillTabs abas={categorias.map((categoria) => abaDaCategoria(categoria, itens))} ativa={ativa?.id ?? ''} aoMudar={definirAtivaId} rotulo="Categorias de serviço" />
      {ativa && agruparPorSubcategoria(ativa).map((grupo) => (
        <GrupoDeCartoes key={grupo.titulo ?? 'sem-subcategoria'} grupo={grupo} itens={itens} aoEscolher={aoEscolher} aoRemover={aoRemover} />
      ))}
    </section>
  )
}
