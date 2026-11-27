import { Pencil, Plus, X } from 'lucide-react'
import type { ServicoDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { cn } from '@/lib/cn.ts'
import { descreverRespostas, descreverValor } from '@/lib/pedido/apresentacao.ts'
import type { ItemEscolhido } from '@/lib/pedido/tipos.ts'

interface AcoesDoCartaoProps {
  servico: ServicoDto
  item: ItemEscolhido | undefined
  aoEscolher: () => void
  aoRemover: () => void
}

function AcoesDoEscolhido({ servico, aoEscolher, aoRemover }: Omit<AcoesDoCartaoProps, 'item'>) {
  return (
    <div className="flex flex-none gap-1">
      {servico.perguntas.length > 0 && (
        <Button variante="secundario" tamanho="icone" aria-label={`Alterar as respostas de ${servico.nome}`} onClick={aoEscolher}>
          <Pencil aria-hidden="true" className="h-4 w-4" />
        </Button>
      )}
      <Button variante="fantasma" tamanho="icone" aria-label={`Remover ${servico.nome}`} onClick={aoRemover}>
        <X aria-hidden="true" className="h-5 w-5" />
      </Button>
    </div>
  )
}

function AcoesDoCartao({ servico, item, aoEscolher, aoRemover }: AcoesDoCartaoProps) {
  if (item) return <AcoesDoEscolhido servico={servico} aoEscolher={aoEscolher} aoRemover={aoRemover} />
  return (
    <Button tamanho="icone" className="rounded-full" aria-label={`Adicionar ${servico.nome}`} onClick={aoEscolher}>
      <Plus aria-hidden="true" className="h-5 w-5" />
    </Button>
  )
}

interface CartaoDeServicoProps extends Omit<AcoesDoCartaoProps, 'item'> {
  /** Presente quando a pessoa já escolheu este serviço. */
  item: ItemEscolhido | undefined
}

/** Um serviço da vitrine: nome, descrição, duração e preço, e o botão de adicionar (ou alterar e remover, se já escolhido). */
export function CartaoDeServico({ servico, item, aoEscolher, aoRemover }: CartaoDeServicoProps) {
  const respostas = item ? descreverRespostas(servico, item) : []

  return (
    <Card className={cn('flex items-start gap-3', item && 'outline-2 outline-brand-default')}>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-text-default">{servico.nome}</h3>
        {servico.descricao && <p className="mt-0.5 text-sm text-neutro-500">{servico.descricao}</p>}
        <p className="mt-1 text-sm font-medium text-neutro-600">{descreverValor(servico, item)}</p>
        {respostas.map((resposta) => (
          <p key={resposta} className="text-xs text-neutro-500">{resposta}</p>
        ))}
      </div>
      <AcoesDoCartao servico={servico} item={item} aoEscolher={aoEscolher} aoRemover={aoRemover} />
    </Card>
  )
}
