import { Trash2 } from 'lucide-react'
import type { BarbeiroPublicoDto, CategoriaDto } from '../../../../shared/contracts.ts'
import { Button } from '@/components/ui/Button.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { CampoDeSelecao, CampoDeTexto } from '@/components/ui/Field.tsx'
import { LIMITES_AGENDAMENTO } from '../../../../shared/contracts.ts'
import type { CamposDaPessoa } from './camposDoAgendamentoDaEquipe.ts'
import { ServicosDaPessoa } from './ServicosDaPessoa.tsx'

interface PessoaDoAgendamentoProps {
  indice: number
  pessoa: CamposDaPessoa
  barbeiros: readonly BarbeiroPublicoDto[]
  categorias: readonly CategoriaDto[]
  /** Com uma só pessoa não há o que remover. */
  podeRemover: boolean
  /** Edição: nome e telefone são do cliente (ficam na tela Clientes), então só dia, horário, barbeiro e serviços mudam. */
  somenteAgendamento?: boolean
  aoMudar: (parcial: Partial<CamposDaPessoa>) => void
  aoRemover: () => void
}

function Cabecalho({ indice, podeRemover, aoRemover }: Pick<PessoaDoAgendamentoProps, 'indice' | 'podeRemover' | 'aoRemover'>) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-neutro-500">Pessoa {indice + 1}</h3>
      {podeRemover && (
        <Button variante="fantasma" tamanho="icone" aria-label={`Remover pessoa ${indice + 1}`} onClick={aoRemover}>
          <Trash2 aria-hidden="true" className="h-4 w-4" />
        </Button>
      )}
    </div>
  )
}

/** Nome e telefone para digitar; na edição, só o nome, em texto. */
function DadosDoCliente({ pessoa, somenteLeitura, aoMudar }: { pessoa: CamposDaPessoa; somenteLeitura: boolean; aoMudar: (parcial: Partial<CamposDaPessoa>) => void }) {
  if (somenteLeitura) return <p className="text-sm font-semibold text-text-default">{pessoa.nome}</p>
  return (
    <>
      <CampoDeTexto rotulo="Nome" required maxLength={LIMITES_AGENDAMENTO.nomeCliente} value={pessoa.nome} onChange={(e) => aoMudar({ nome: e.target.value })} />
      <CampoDeTexto rotulo="Telefone (WhatsApp)" type="tel" dica="Pode ficar em branco se ainda não tiver o contato." value={pessoa.telefone} onChange={(e) => aoMudar({ telefone: e.target.value })} />
    </>
  )
}

/** Uma pessoa do agendamento: quem é, com qual barbeiro e a que horas, e os serviços dela. */
export function PessoaDoAgendamento({ indice, pessoa, barbeiros, categorias, podeRemover, somenteAgendamento = false, aoMudar, aoRemover }: PessoaDoAgendamentoProps) {
  return (
    <Card className="space-y-3">
      <Cabecalho indice={indice} podeRemover={podeRemover} aoRemover={aoRemover} />
      <DadosDoCliente pessoa={pessoa} somenteLeitura={somenteAgendamento} aoMudar={aoMudar} />
      <div className="grid grid-cols-2 gap-3">
        <CampoDeSelecao rotulo="Barbeiro" required value={pessoa.barbeiroId} onChange={(e) => aoMudar({ barbeiroId: e.target.value })}>
          {barbeiros.map((barbeiro) => (
            <option key={barbeiro.id} value={barbeiro.id}>
              {barbeiro.nome}
            </option>
          ))}
        </CampoDeSelecao>
        <CampoDeTexto rotulo="Horário" required type="time" value={pessoa.hora} onChange={(e) => aoMudar({ hora: e.target.value })} />
      </div>
      <ServicosDaPessoa categorias={categorias} itens={pessoa.itens} aoMudar={(itens) => aoMudar({ itens })} />
    </Card>
  )
}
