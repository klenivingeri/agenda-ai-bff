import { useEffect, useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { formatarTelefone } from '@/lib/telefone.ts'
import { useValorComAtraso } from '@/hooks/useValorComAtraso.ts'
import { buscarClientes } from '@/services/clientesService.ts'
import { LIMITES_AGENDAMENTO } from '../../../../shared/contracts.ts'

/** Clientes cujo nome ou telefone combina com o que foi digitado. Sem acesso à lista (barbeiro recebe 403) ou com erro, não há sugestões: o campo segue como texto livre. */
function useSugestoes(texto: string, ativo: boolean): ClientePainelDto[] {
  const termo = useValorComAtraso(texto.trim())
  const [achados, definir] = useState<ClientePainelDto[]>([])

  useEffect(() => {
    let atual = true
    const buscar = termo === '' || !ativo ? Promise.resolve([]) : buscarClientes(termo, 1).then((r) => r.clientes)
    buscar.catch(() => []).then((clientes) => atual && definir(clientes))
    return () => {
      atual = false
    }
  }, [termo, ativo])

  return ativo && termo !== '' ? achados : []
}

interface NomeComSugestoesProps {
  nome: string
  aoDigitar: (nome: string) => void
  /** Escolheu alguém da lista: nome e, se ele tiver, o telefone. */
  aoEscolher: (cliente: ClientePainelDto) => void
}

function ListaDeSugestoes({ clientes, aoEscolher }: { clientes: readonly ClientePainelDto[]; aoEscolher: (cliente: ClientePainelDto) => void }) {
  return (
    <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-neutro-200 bg-bg-component p-1 shadow-xl">
      {clientes.map((cliente) => (
        <li key={cliente.clienteId}>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => aoEscolher(cliente)} className="flex w-full items-baseline justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-neutro-100">
            <span className="truncate font-medium text-text-default">{cliente.nome}</span>
            <span className="flex-none text-xs text-neutro-500">{formatarTelefone(cliente.telefone)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Campo Nome que, ao digitar, lista os clientes já cadastrados; tocar num deles preenche nome e telefone. A lista some quando o nome já é o de alguém dela (acabou de escolher). */
export function NomeComSugestoes({ nome, aoDigitar, aoEscolher }: NomeComSugestoesProps) {
  const [focado, setFocado] = useState(false)
  const sugestoes = useSugestoes(nome, focado)
  const escolhido = sugestoes.some((cliente) => cliente.nome === nome)

  return (
    <div className="relative">
      <CampoDeTexto rotulo="Nome" autoComplete="off" required maxLength={LIMITES_AGENDAMENTO.nomeCliente} value={nome} onChange={(e) => aoDigitar(e.target.value)} onFocus={() => setFocado(true)} onBlur={() => setFocado(false)} />
      {sugestoes.length > 0 && !escolhido && <ListaDeSugestoes clientes={sugestoes} aoEscolher={aoEscolher} />}
    </div>
  )
}
