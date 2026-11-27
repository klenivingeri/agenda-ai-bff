import { Users } from 'lucide-react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { SeloDeContatoVerificado } from '@/components/SeloDeContatoVerificado.tsx'
import { Card } from '@/components/ui/Card.tsx'
import { EmptyState } from '@/components/ui/EmptyState.tsx'
import { formatarTelefone } from '@/lib/telefone.ts'

interface ListaDeClientesProps {
  clientes: readonly ClientePainelDto[]
  /** Há uma busca ativa: muda o texto de quando não há ninguém. */
  filtrada: boolean
  aoAbrir: (cliente: ClientePainelDto) => void
}

function LinhaDoCliente({ cliente, aoAbrir }: { cliente: ClientePainelDto; aoAbrir: (cliente: ClientePainelDto) => void }) {
  return (
    <li>
      <button type="button" onClick={() => aoAbrir(cliente)} className="block w-full rounded-xl text-left" aria-label={`Abrir ${cliente.nome}`}>
        <Card className="flex items-center gap-3 transition hover:bg-neutro-100">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold text-text-default">{cliente.nome}</h3>
            <p className="truncate text-xs text-neutro-500">{formatarTelefone(cliente.telefone)}</p>
          </div>
          {cliente.contatoConfirmado && <SeloDeContatoVerificado />}
        </Card>
      </button>
    </li>
  )
}

/** Clientes da barbearia em ordem alfabética. Tocar numa linha abre o cliente. */
export function ListaDeClientes({ clientes, filtrada, aoAbrir }: ListaDeClientesProps) {
  if (clientes.length === 0) {
    const descricao = filtrada ? 'Ninguém combina com essa busca. Tente outro nome ou parte do telefone.' : 'Quem agendar pelo site aparece aqui.'
    return <EmptyState icone={Users} titulo={filtrada ? 'Nenhum cliente encontrado' : 'Nenhum cliente ainda'} descricao={descricao} />
  }
  return (
    <ul className="space-y-2">
      {clientes.map((cliente) => (
        <LinhaDoCliente key={cliente.clienteId} cliente={cliente} aoAbrir={aoAbrir} />
      ))}
    </ul>
  )
}
