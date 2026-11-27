import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button.tsx'
import { PillTabs } from '@/components/ui/PillTabs.tsx'
import type { PessoaDoPedido } from '@/lib/pedido/tipos.ts'

interface SeletorDePessoasProps {
  pessoas: PessoaDoPedido[]
  ativaId: string
  aoSelecionar: (id: string) => void
  aoRemover: (id: string) => void
}

/**
 * Com mais de uma pessoa no agendamento (docs/explore.md, 2.2.1), as abas dizem para quem os serviços abaixo estão
 * sendo escolhidos. Quem adiciona a pessoa é o botão da tela de horário; aqui só se troca e se remove.
 */
export function SeletorDePessoas({ pessoas, ativaId, aoSelecionar, aoRemover }: SeletorDePessoasProps) {
  const ativa = pessoas.find((pessoa) => pessoa.id === ativaId)
  if (pessoas.length <= 1 || !ativa) return null

  const abas = pessoas.map(({ id, nome }) => ({ id, rotulo: nome }))

  return (
    <div className="space-y-1">
      <PillTabs abas={abas} ativa={ativaId} aoMudar={aoSelecionar} rotulo="Pessoa que recebe os serviços" />
      <Button variante="fantasma" onClick={() => aoRemover(ativa.id)}>
        <Trash2 aria-hidden="true" className="h-4 w-4 text-danger" />
        Remover {ativa.nome}
      </Button>
    </div>
  )
}
