import { Plus } from 'lucide-react'
import { LIMITES_CATALOGO } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { CartaoDePergunta } from './CartaoDePergunta.tsx'
import { novaPergunta, removerDaLista, substituirNaLista, type CamposDaPergunta } from './camposDoServico.ts'

interface EditorDePerguntasProps {
  perguntas: readonly CamposDaPergunta[]
  aoMudar: (perguntas: CamposDaPergunta[]) => void
}

/** Questionário opcional do serviço: usado quando a duração ou o preço dependem da resposta do cliente (docs/explore.md, 2.1). */
export function EditorDePerguntas({ perguntas, aoMudar }: EditorDePerguntasProps) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-text-default">Perguntas</h3>
        <p className="text-xs text-neutro-500">Use quando a duração ou o preço mudam conforme o cliente. Cada opção soma (ou subtrai) minutos e reais.</p>
      </div>
      {perguntas.map((pergunta, posicao) => (
        <CartaoDePergunta key={pergunta.id ?? posicao} pergunta={pergunta} numero={posicao + 1} aoMudar={(nova) => aoMudar(substituirNaLista(perguntas, posicao, nova))} aoRemover={() => aoMudar(removerDaLista(perguntas, posicao))} />
      ))}
      <Button variante="secundario" disabled={perguntas.length >= LIMITES_CATALOGO.perguntasPorServico} onClick={() => aoMudar([...perguntas, novaPergunta()])}>
        <Plus aria-hidden="true" className="h-4 w-4" /> Adicionar pergunta
      </Button>
    </section>
  )
}
