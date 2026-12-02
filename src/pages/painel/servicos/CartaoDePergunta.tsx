import { Plus, Trash2 } from 'lucide-react'
import { LIMITES_CATALOGO } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { novaOpcao, removerDaLista, substituirNaLista, type CamposDaOpcao, type CamposDaPergunta } from './camposDoServico.ts'

interface LinhaDeOpcaoProps {
  opcao: CamposDaOpcao
  numero: number
  podeRemover: boolean
  aoMudar: (opcao: CamposDaOpcao) => void
  aoRemover: () => void
}

function LinhaDeOpcao({ opcao, numero, podeRemover, aoMudar, aoRemover }: LinhaDeOpcaoProps) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <CampoDeTexto rotulo={`Opção ${numero}`} required maxLength={LIMITES_CATALOGO.rotuloOpcao} value={opcao.rotulo} onChange={(e) => aoMudar({ ...opcao, rotulo: e.target.value })} />
        <Button variante="fantasma" tamanho="icone" aria-label={`Remover opção ${numero}`} disabled={!podeRemover} onClick={aoRemover}>
          <Trash2 aria-hidden="true" className="h-4 w-4 text-danger" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <CampoDeTexto rotulo="Duração (min)" placeholder="Ex.: +10…" value={opcao.ajusteDuracaoMin} onChange={(e) => aoMudar({ ...opcao, ajusteDuracaoMin: e.target.value })} />
        <CampoDeTexto rotulo="Preço (R$)" placeholder="Ex.: +5…" value={opcao.ajustePreco} onChange={(e) => aoMudar({ ...opcao, ajustePreco: e.target.value })} />
      </div>
    </div>
  )
}

interface CartaoDePerguntaProps {
  pergunta: CamposDaPergunta
  numero: number
  aoMudar: (pergunta: CamposDaPergunta) => void
  aoRemover: () => void
}

function OpcoesDaPergunta({ pergunta, aoMudar }: Pick<CartaoDePerguntaProps, 'pergunta' | 'aoMudar'>) {
  const { opcoes } = pergunta
  const mudarOpcoes = (novas: CamposDaOpcao[]) => aoMudar({ ...pergunta, opcoes: novas })
  return (
    <>
      {opcoes.map((opcao, posicao) => (
        <LinhaDeOpcao key={posicao} opcao={opcao} numero={posicao + 1} podeRemover={opcoes.length > 2} aoMudar={(nova) => mudarOpcoes(substituirNaLista(opcoes, posicao, nova))} aoRemover={() => mudarOpcoes(removerDaLista(opcoes, posicao))} />
      ))}
      <Button variante="fantasma" disabled={opcoes.length >= LIMITES_CATALOGO.opcoesPorPergunta} onClick={() => mudarOpcoes([...opcoes, novaOpcao()])}>
        <Plus aria-hidden="true" className="h-4 w-4" /> Adicionar opção
      </Button>
    </>
  )
}

/** Uma pergunta do questionário do serviço, com as opções e quanto cada uma soma à duração e ao preço. */
export function CartaoDePergunta({ pergunta, numero, aoMudar, aoRemover }: CartaoDePerguntaProps) {
  return (
    <Card className="space-y-3">
      <CampoDeTexto rotulo={`Pergunta ${numero}`} dica="Ex.: Tamanho do cabelo" required maxLength={LIMITES_CATALOGO.enunciadoPergunta} value={pergunta.enunciado} onChange={(e) => aoMudar({ ...pergunta, enunciado: e.target.value })} />
      <OpcoesDaPergunta pergunta={pergunta} aoMudar={aoMudar} />
      <Button variante="fantasma" className="text-danger" onClick={aoRemover}>
        <Trash2 aria-hidden="true" className="h-4 w-4 text-danger" /> Remover pergunta
      </Button>
    </Card>
  )
}
