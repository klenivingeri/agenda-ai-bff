import { X } from 'lucide-react'
import type { CategoriaDto, ItemDoPedidoDto, PerguntaServicoDto, ServicoDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CampoDeSelecao } from '@/components/ui/Field.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { indexarServicos, valorDoItem, type ValorDoItem } from '@/lib/pedido/calculo.ts'
import { itemDoServico } from './camposDoAgendamentoDaEquipe.ts'

interface ServicosDaPessoaProps {
  categorias: readonly CategoriaDto[]
  itens: ItemDoPedidoDto[]
  aoMudar: (itens: ItemDoPedidoDto[]) => void
}

interface ItemEscolhidoProps {
  servico: ServicoDto
  item: ItemDoPedidoDto
  aoMudar: (item: ItemDoPedidoDto) => void
  aoRemover: () => void
}

/** A resposta de uma pergunta do serviço, escolhida pela posição da opção. */
function PerguntaDoServico({ pergunta, resposta, aoResponder }: { pergunta: PerguntaServicoDto; resposta: number; aoResponder: (posicao: number) => void }) {
  return (
    <CampoDeSelecao rotulo={pergunta.enunciado} value={resposta} onChange={(e) => aoResponder(Number(e.target.value))}>
      {pergunta.opcoes.map((opcao, posicao) => (
        <option key={opcao.rotulo} value={posicao}>
          {opcao.rotulo}
        </option>
      ))}
    </CampoDeSelecao>
  )
}

/** Tempo e custo, já com o ajuste das respostas. */
function ValorDoServico({ valor }: { valor: ValorDoItem }) {
  return <p className="text-xs text-neutro-500">{formatarDuracao(valor.duracaoMin)} · {formatarPreco(valor.preco)}</p>
}

/** Soma de todos os serviços da pessoa; só aparece com ao menos um serviço escolhido. */
function TotalDaPessoa({ valores }: { valores: ValorDoItem[] }) {
  if (valores.length === 0) return null
  const total = valores.reduce((soma, valor) => ({ duracaoMin: soma.duracaoMin + valor.duracaoMin, preco: soma.preco + valor.preco }), { duracaoMin: 0, preco: 0 })
  return (
    <p className="flex justify-between gap-2 text-sm font-semibold text-text-default">
      <span>Tempo total: {formatarDuracao(total.duracaoMin)}</span>
      <span>Total: {formatarPreco(Math.round(total.preco * 100) / 100)}</span>
    </p>
  )
}

/** Um serviço escolhido, com uma seleção por pergunta dele (tamanho, tipo...). */
function ItemEscolhido({ servico, item, aoMudar, aoRemover }: ItemEscolhidoProps) {
  return (
    <li className="min-w-48 flex-1 space-y-2 rounded-lg bg-neutro-100 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-text-default">{servico.nome}</span>
        <Button variante="fantasma" tamanho="icone" aria-label={`Remover ${servico.nome}`} onClick={aoRemover}>
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      </div>
      {servico.perguntas.map((pergunta) => (
        <PerguntaDoServico key={pergunta.id} pergunta={pergunta} resposta={item.respostas[pergunta.id] ?? 0} aoResponder={(posicao) => aoMudar({ ...item, respostas: { ...item.respostas, [pergunta.id]: posicao } })} />
      ))}
      <ValorDoServico valor={valorDoItem(servico, item.respostas)} />
    </li>
  )
}

/** Escolhe o serviço pelo nome, agrupado por categoria; ao escolher, ele entra na lista e a seleção volta ao início. */
function SeletorDeServico({ categorias, aoEscolher }: { categorias: readonly CategoriaDto[]; aoEscolher: (servico: ServicoDto) => void }) {
  const todos = categorias.flatMap((categoria) => categoria.servicos)
  return (
    <CampoDeSelecao rotulo="Adicionar serviço" value="" onChange={(e) => { const servico = todos.find((outro) => outro.id === e.target.value); if (servico) aoEscolher(servico) }}>
      <option value="">Escolha um serviço</option>
      {categorias.map((categoria) => (
        <optgroup key={categoria.id} label={categoria.nome}>
          {categoria.servicos.map((servico) => (
            <option key={servico.id} value={servico.id}>
              {servico.nome} · {servico.duracaoBaseMin} min
            </option>
          ))}
        </optgroup>
      ))}
    </CampoDeSelecao>
  )
}

/** Os serviços de uma pessoa: os já escolhidos (com as perguntas) e o seletor para adicionar mais. */
export function ServicosDaPessoa({ categorias, itens, aoMudar }: ServicosDaPessoaProps) {
  const porId = indexarServicos(categorias)
  const valores = itens.flatMap((item) => { const servico = porId.get(item.servicoId); return servico ? [valorDoItem(servico, item.respostas)] : [] })
  return (
    <div className="space-y-2">
      <ul className="flex flex-wrap gap-2">
        {itens.map((item, indice) => {
          const servico = porId.get(item.servicoId)
          if (!servico) return null
          return <ItemEscolhido key={`${item.servicoId}-${indice}`} servico={servico} item={item} aoMudar={(novo) => aoMudar(itens.map((atual, posicao) => (posicao === indice ? novo : atual)))} aoRemover={() => aoMudar(itens.filter((_, posicao) => posicao !== indice))} />
        })}
      </ul>
      <TotalDaPessoa valores={valores} />
      <SeletorDeServico categorias={categorias} aoEscolher={(servico) => aoMudar([...itens, itemDoServico(servico)])} />
    </div>
  )
}
