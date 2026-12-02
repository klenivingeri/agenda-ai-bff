import { UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button.tsx'
import { adicionarPessoa, MAXIMO_DE_PESSOAS } from '@/lib/pedido/edicao.ts'
import { useSite } from '@/site/siteContext.ts'
import type { PedidoEmAndamento } from '../usePedido.ts'

/** Só faz sentido depois que a última pessoa já escolheu algum serviço: senão sobraria um grupo vazio. */
function podeAdicionar({ pessoas }: PedidoEmAndamento['rascunho']): boolean {
  return pessoas.length < MAXIMO_DE_PESSOAS && (pessoas.at(-1)?.itens.length ?? 0) > 0
}

/**
 * "Adicionar pessoa" (docs/explore.md, 2.2.1): cria um novo grupo de serviços no mesmo agendamento e leva para a Home
 * já com a pessoa nova selecionada, para escolher os serviços dela.
 */
export function BotaoAdicionarPessoa({ pedido, className }: { pedido: PedidoEmAndamento; className?: string }) {
  const navegar = useNavigate()
  const { site } = useSite()
  // Com `ultrapassaGrade` não há atendimento seguido: mais de uma pessoa só no "ao mesmo tempo", que ainda não existe.
  if (site.configuracao.ultrapassaGrade || !podeAdicionar(pedido.rascunho)) return null

  const adicionar = () => {
    const pessoaId = adicionarPessoa(pedido.rascunho).pessoas.at(-1)?.id ?? null
    pedido.alterar(adicionarPessoa)
    navegar('/', { state: { pessoaId } })
  }

  return (
    <Button variante="secundario" className={className} onClick={adicionar}>
      <UserPlus aria-hidden="true" className="h-4 w-4" />
      Adicionar pessoa
    </Button>
  )
}
