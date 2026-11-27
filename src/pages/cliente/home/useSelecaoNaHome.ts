import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import type { ServicoDto } from '../../../../shared/contracts.ts'
import { definirItem, pessoaOuPrimeira, removerItem, removerPessoa } from '@/lib/pedido/edicao.ts'
import type { PessoaDoPedido, RespostasDoItem } from '@/lib/pedido/tipos.ts'
import { usePedido, type PedidoEmAndamento } from '../usePedido.ts'

interface SelecaoDePessoas {
  /** Pessoa para quem os serviços estão sendo escolhidos agora. */
  pessoa: PessoaDoPedido
  selecionarPessoa: (id: string) => void
  removerUmaPessoa: (id: string) => void
}

/** A tela de horário manda para a Home com a pessoa recém-adicionada, para o cliente escolher os serviços dela. */
function pessoaVindaDoHorario(state: unknown): string | null {
  const id = (state as { pessoaId?: unknown } | null)?.pessoaId
  return typeof id === 'string' ? id : null
}

function useSelecaoDePessoas({ rascunho, alterar }: PedidoEmAndamento): SelecaoDePessoas {
  const { state } = useLocation()
  const [pessoaId, selecionarPessoa] = useState<string | null>(() => pessoaVindaDoHorario(state))

  return {
    pessoa: pessoaOuPrimeira(rascunho, pessoaId),
    selecionarPessoa,
    removerUmaPessoa: (id) => {
      alterar((atual) => removerPessoa(atual, id))
      selecionarPessoa(null)
    },
  }
}

interface SelecaoDeServicos {
  /** Serviço com perguntas aguardando as respostas no modal. */
  emPerguntas: ServicoDto | null
  escolher: (servico: ServicoDto) => void
  confirmarRespostas: (respostas: RespostasDoItem) => void
  fecharPerguntas: () => void
  remover: (servicoId: string) => void
}

function useSelecaoDeServicos({ alterar }: PedidoEmAndamento, pessoa: PessoaDoPedido): SelecaoDeServicos {
  const [emPerguntas, definirEmPerguntas] = useState<ServicoDto | null>(null)
  const incluir = (servicoId: string, respostas: RespostasDoItem) => alterar((atual) => definirItem(atual, pessoa.id, { servicoId, respostas }))

  return {
    emPerguntas,
    // Serviço sem pergunta entra direto; com pergunta, só entra quando o modal confirma.
    escolher: (servico) => (servico.perguntas.length === 0 ? incluir(servico.id, {}) : definirEmPerguntas(servico)),
    confirmarRespostas: (respostas) => {
      if (emPerguntas) incluir(emPerguntas.id, respostas)
      definirEmPerguntas(null)
    },
    fecharPerguntas: () => definirEmPerguntas(null),
    remover: (servicoId) => alterar((atual) => removerItem(atual, pessoa.id, servicoId)),
  }
}

export interface SelecaoNaHome extends SelecaoDePessoas, SelecaoDeServicos {
  pedido: PedidoEmAndamento
}

/** Estado da Home que não é o rascunho: qual pessoa recebe os serviços e qual serviço está no modal de perguntas. */
export function useSelecaoNaHome(): SelecaoNaHome {
  const pedido = usePedido()
  const pessoas = useSelecaoDePessoas(pedido)
  const servicos = useSelecaoDeServicos(pedido, pessoas.pessoa)
  return { pedido, ...pessoas, ...servicos }
}
