import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { valorDoItem, motivoDeBloqueio, type TotalDoPedido } from '@/lib/pedido/calculo.ts'
import type { PessoaDoPedido, ServicosPorId } from '@/lib/pedido/tipos.ts'

interface ListaDaPessoaProps {
  pessoa: PessoaDoPedido
  servicos: ServicosPorId
  mostrarNome: boolean
  aoRemover?: (id: string) => void
}

function CabecalhoDaPessoa({ pessoa, aoRemover }: { pessoa: PessoaDoPedido; aoRemover?: (id: string) => void }) {
  return (
    <div className="mb-1 flex items-center justify-between gap-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-neutro-500">{pessoa.nome}</p>
      {aoRemover && (
        <Button variante="fantasma" tamanho="icone" className="h-8 w-8" aria-label={`Remover ${pessoa.nome}`} onClick={() => aoRemover(pessoa.id)}>
          <X aria-hidden="true" className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}

function ListaDaPessoa({ pessoa, servicos, mostrarNome, aoRemover }: ListaDaPessoaProps) {
  if (pessoa.itens.length === 0) return null

  return (
    <div>
      {mostrarNome && <CabecalhoDaPessoa pessoa={pessoa} aoRemover={aoRemover} />}
      <ul className="space-y-1 text-sm">
        {pessoa.itens.map((item) => {
          const servico = servicos.get(item.servicoId)
          if (!servico) return null
          return (
            <li key={item.servicoId} className="flex justify-between gap-3 text-text-default">
              <span className="min-w-0">{servico.nome}</span>
              <span className="flex-none text-neutro-600">{formatarPreco(valorDoItem(servico, item.respostas).preco)}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

interface ResumoDoPedidoProps {
  pessoas: PessoaDoPedido[]
  servicos: ServicosPorId
  total: TotalDoPedido
  /** Botão ou link da próxima etapa; fica embaixo do total. */
  acao: ReactNode
  /** Quando dado, cada pessoa (havendo mais de uma) ganha um botão de remover. */
  aoRemoverPessoa?: (id: string) => void
}

/** Cartão do computador: serviços por pessoa, total ao vivo (duração e preço) e o botão da próxima etapa. */
export function ResumoDoPedido({ pessoas, servicos, total, acao, aoRemoverPessoa }: ResumoDoPedidoProps) {
  const motivo = total.quantidade > 0 ? motivoDeBloqueio(total) : null

  return (
    <Card className="space-y-3">
      <h2 className="text-base font-bold text-text-default">Seu agendamento</h2>
      {total.quantidade === 0 && <p className="text-sm text-neutro-500">Nenhum serviço escolhido ainda.</p>}
      {pessoas.map((pessoa) => (
        <ListaDaPessoa key={pessoa.id} pessoa={pessoa} servicos={servicos} mostrarNome={pessoas.length > 1} aoRemover={aoRemoverPessoa} />
      ))}
      <div className="flex justify-between border-t border-neutro-200 pt-3 font-semibold text-text-default">
        <span>{formatarDuracao(total.duracaoMin)}</span>
        <span>{formatarPreco(total.preco)}</span>
      </div>
      {motivo && <p role="alert" className="text-sm text-danger">{motivo}</p>}
      {acao}
    </Card>
  )
}
