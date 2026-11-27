import { useState } from 'react'
import type { OpcaoPerguntaDto, PerguntaServicoDto, ServicoDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { formatarDuracao, formatarPreco } from '@/lib/formatacao.ts'
import { descreverAjuste } from '@/lib/pedido/apresentacao.ts'
import { itemCompleto, valorDoItem } from '@/lib/pedido/calculo.ts'
import type { RespostasDoItem } from '@/lib/pedido/tipos.ts'

interface PerguntaDoServicoProps {
  pergunta: PerguntaServicoDto
  escolhida: number | undefined
  aoEscolher: (posicao: number) => void
}

/** Cada opção mostra o que soma ao serviço (tempo e valor); a tabela do rodapé fecha a conta. */
function PerguntaDoServico({ pergunta, escolhida, aoEscolher }: PerguntaDoServicoProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-semibold text-text-default">{pergunta.enunciado}</legend>
      {pergunta.opcoes.map((opcao, posicao) => (
        <label
          key={posicao}
          className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ring-1 ring-neutro-300 has-checked:bg-brand-default/10 has-checked:ring-2 has-checked:ring-brand-default"
        >
          <span className="flex items-center gap-2 text-text-default">
            <input type="radio" name={pergunta.id} checked={escolhida === posicao} onChange={() => aoEscolher(posicao)} className="accent-brand-default" />
            {opcao.rotulo}
          </span>
          <span className="text-xs text-neutro-500">{descreverAjuste(opcao)}</span>
        </label>
      ))}
    </fieldset>
  )
}

const textoDoValor = (duracaoMin: number, preco: number): string => `${formatarDuracao(duracaoMin)} · ${formatarPreco(preco)}`

interface EscolhaFeita {
  perguntaId: string
  opcao: OpcaoPerguntaDto
}

/** As opções já marcadas, na ordem das perguntas. */
function opcoesEscolhidas(servico: ServicoDto, respostas: RespostasDoItem): EscolhaFeita[] {
  return servico.perguntas.flatMap((pergunta) => {
    const opcao = pergunta.opcoes[respostas[pergunta.id] ?? -1]
    return opcao ? [{ perguntaId: pergunta.id, opcao }] : []
  })
}

function Linha({ rotulo, valor, estilo = '' }: { rotulo: string; valor: string; estilo?: string }) {
  return (
    <div className={`flex justify-between gap-3 py-0.5 ${estilo}`}>
      <span>{rotulo}</span>
      <span className="text-right">{valor}</span>
    </div>
  )
}

/**
 * A conta inteira: o serviço (a base, que não aparece em nenhuma opção), uma linha por opção escolhida
 * com o que ela soma e o total. Opção sem ajuste aparece como "incluso".
 */
function TabelaDeResumo({ servico, respostas }: { servico: ServicoDto; respostas: RespostasDoItem }) {
  const total = valorDoItem(servico, respostas)

  return (
    <div aria-live="polite" className="text-sm text-text-default">
      <Linha rotulo="Serviço" valor={textoDoValor(servico.duracaoBaseMin, servico.preco)} />
      {opcoesEscolhidas(servico, respostas).map(({ perguntaId, opcao }) => (
        <Linha key={perguntaId} rotulo={opcao.rotulo} valor={descreverAjuste(opcao) || 'incluso'} estilo="text-neutro-500" />
      ))}
      <Linha rotulo="Total" valor={textoDoValor(total.duracaoMin, total.preco)} estilo="mt-1 border-t border-neutro-200 pt-1 font-semibold" />
    </div>
  )
}

interface RodapeDoModalProps {
  servico: ServicoDto
  respostas: RespostasDoItem
  aoConfirmar: () => void
}

/** A tabela da conta e o botão, que só liga quando todas as perguntas foram respondidas. */
function RodapeDoModal({ servico, respostas, aoConfirmar }: RodapeDoModalProps) {
  return (
    <div className="space-y-3 border-t border-neutro-200 pt-3">
      <TabelaDeResumo servico={servico} respostas={respostas} />
      <div className="flex justify-end">
        <Button disabled={!itemCompleto(servico, respostas)} onClick={aoConfirmar}>
          Confirmar
        </Button>
      </div>
    </div>
  )
}

interface ModalDePerguntasProps {
  servico: ServicoDto
  respostasIniciais: RespostasDoItem
  aoConfirmar: (respostas: RespostasDoItem) => void
  aoFechar: () => void
}

/** Perguntas do serviço (docs/explore.md, 2.1): a duração e o preço só ficam definidos depois das respostas. */
export function ModalDePerguntas({ servico, respostasIniciais, aoConfirmar, aoFechar }: ModalDePerguntasProps) {
  const [respostas, definirRespostas] = useState<RespostasDoItem>(respostasIniciais)

  return (
    <Modal titulo={servico.nome} aoFechar={aoFechar}>
      <div className="space-y-4">
        {servico.perguntas.map((pergunta) => (
          <PerguntaDoServico key={pergunta.id} pergunta={pergunta} escolhida={respostas[pergunta.id]} aoEscolher={(posicao) => definirRespostas({ ...respostas, [pergunta.id]: posicao })} />
        ))}
        <RodapeDoModal servico={servico} respostas={respostas} aoConfirmar={() => aoConfirmar(respostas)} />
      </div>
    </Modal>
  )
}
