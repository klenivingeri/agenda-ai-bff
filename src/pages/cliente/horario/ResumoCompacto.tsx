import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { descreverQuantidade } from '@/lib/pedido/apresentacao.ts'
import { calcularPedido, type TotalDoPedido } from '@/lib/pedido/calculo.ts'
import type { PessoaDoPedido, ServicosPorId } from '@/lib/pedido/tipos.ts'

const descreverTotal = (total: TotalDoPedido): string =>
  `${descreverQuantidade(total.quantidade)} · ${formatarDuracao(total.duracaoMin)} · ${formatarPreco(total.preco)}`

/** Um grupo de serviços: de quem é (quando há mais de uma pessoa), o que ela escolheu e o link para alterar. */
function GrupoDaPessoa({ pessoa, servicos, mostrarNome, aoRemover }: { pessoa: PessoaDoPedido; servicos: ServicosPorId; mostrarNome: boolean; aoRemover: (id: string) => void }) {
  return (
    <Card className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        {mostrarNome && <p className="text-xs font-semibold uppercase tracking-wide text-neutro-500">{pessoa.nome}</p>}
        <p className="text-sm font-medium text-text-default">{descreverTotal(calcularPedido([pessoa], servicos))}</p>
      </div>
      <div className="flex flex-none items-center gap-3">
        <Link to="/" state={{ pessoaId: pessoa.id }} className="text-sm font-semibold text-brand-default underline-offset-2 hover:underline">
          Alterar
        </Link>
        {mostrarNome && (
          <Button variante="fantasma" tamanho="icone" aria-label={`Remover ${pessoa.nome}`} onClick={() => aoRemover(pessoa.id)}>
            <X aria-hidden="true" className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Card>
  )
}

interface ResumoCompactoProps {
  pessoas: PessoaDoPedido[]
  servicos: ServicosPorId
  total: TotalDoPedido
  aoRemover: (id: string) => void
}

/**
 * O que já foi escolhido, no celular e no tablet (no computador o resumo completo fica ao lado). Cada pessoa é um
 * grupo separado, como na Home; com mais de uma, uma linha final soma o agendamento.
 */
export function ResumoCompacto({ pessoas, servicos, total, aoRemover }: ResumoCompactoProps) {
  const comServicos = pessoas.filter((pessoa) => pessoa.itens.length > 0)
  const varias = comServicos.length > 1

  return (
    <div className="space-y-2 lg:hidden">
      {comServicos.map((pessoa) => (
        <GrupoDaPessoa key={pessoa.id} pessoa={pessoa} servicos={servicos} mostrarNome={varias} aoRemover={aoRemover} />
      ))}
      {varias && <p className="px-1 text-sm font-semibold text-text-default">Total: {descreverTotal(total)}</p>}
    </div>
  )
}
