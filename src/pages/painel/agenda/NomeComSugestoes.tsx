import { useEffect, useState } from 'react'
import type { ClientePainelDto } from '../../../../shared/clientes.ts'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { formatarTelefone } from '@/lib/telefone.ts'
import { useValorComAtraso } from '@/hooks/useValorComAtraso.ts'
import { buscarClientes } from '@/services/clientesService.ts'
import { AvisoSemCadastro } from './AvisoSemCadastro.tsx'
import { LIMITES_AGENDAMENTO } from '../../../../shared/contracts.ts'

interface Busca {
  termo: string
  clientes: ClientePainelDto[]
}

/**
 * Clientes cujo nome ou telefone combina com o que foi digitado, junto do termo a que o resultado responde (sem isso não dá
 * para saber se a resposta é do que está na tela). Sem acesso à lista (barbeiro recebe 403) ou com erro, não há resultado:
 * o campo segue como texto livre.
 */
function useBusca(texto: string): Busca | null {
  const termo = useValorComAtraso(texto.trim())
  const [busca, definir] = useState<Busca | null>(null)

  useEffect(() => {
    let atual = true
    const buscar = termo === '' ? Promise.resolve(null) : buscarClientes(termo, 1).then((r) => ({ termo, clientes: r.clientes }))
    buscar.catch(() => null).then((resultado) => atual && definir(resultado))
    return () => {
      atual = false
    }
  }, [termo])

  return busca
}

const mesmoNome = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

interface NomeComSugestoesProps {
  nome: string
  /** Telefone já digitado: o aviso de "sem cadastro" cadastra o cliente com ele. */
  telefone: string
  /** Cliente já escolhido ou cadastrado: sem aviso. */
  clienteId?: string
  aoDigitar: (nome: string) => void
  /** Escolheu (ou acabou de cadastrar) alguém: nome, telefone e o ID dele. */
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

/** Campo Nome que, ao digitar, lista os clientes já cadastrados; tocar num deles preenche nome e telefone. Sem ninguém com esse nome, avisa e oferece cadastrar. */
export function NomeComSugestoes({ nome, telefone, clienteId, aoDigitar, aoEscolher }: NomeComSugestoesProps) {
  const [focado, setFocado] = useState(false)
  const busca = useBusca(nome)
  const respondeAoTexto = busca !== null && busca.termo === nome.trim()
  const sugestoes = respondeAoTexto ? busca.clientes : []
  const escolhido = sugestoes.some((cliente) => cliente.nome === nome)
  const semCadastro = respondeAoTexto && !clienteId && !sugestoes.some((cliente) => mesmoNome(cliente.nome, nome))

  return (
    <div className="relative">
      <CampoDeTexto rotulo="Nome" autoComplete="off" required maxLength={LIMITES_AGENDAMENTO.nomeCliente} value={nome} onChange={(e) => aoDigitar(e.target.value)} onFocus={() => setFocado(true)} onBlur={() => setFocado(false)} />
      {focado && sugestoes.length > 0 && !escolhido && <ListaDeSugestoes clientes={sugestoes} aoEscolher={aoEscolher} />}
      {semCadastro && <AvisoSemCadastro nome={nome.trim()} telefone={telefone} aoCadastrar={aoEscolher} />}
    </div>
  )
}
