import { useCallback, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { ClienteDetalheDto, ClientePainelDto } from '../../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { Modal } from '@/components/ui/Modal.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import type { EstadoDoRecurso } from '@/hooks/useRecurso.ts'
import { buscarCliente } from '@/services/clientesService.ts'
import { useRecursoDoPainel } from '../useRecursoDoPainel.ts'
import { FormularioDoCliente } from './FormularioDoCliente.tsx'
import { HistoricoDoCliente } from './HistoricoDoCliente.tsx'
import { ModalDeExclusaoDeCliente } from './ModalDeExclusaoDeCliente.tsx'
import { ResumoDoCliente } from './ResumoDoCliente.tsx'

interface ModalDeClienteProps {
  /** O cliente como veio da lista: dá o nome do título enquanto o detalhe carrega. */
  cliente: ClientePainelDto
  aoFechar: () => void
  /** Busca a lista de novo, depois de salvar ou excluir. */
  aoAlterar: () => Promise<void>
}

interface DetalheProps {
  detalhe: ClienteDetalheDto
  aoSalvar: () => Promise<void>
  aoExcluir: () => void
}

function ConteudoDoCliente({ detalhe, aoSalvar, aoExcluir }: DetalheProps) {
  return (
    <div className="space-y-5">
      <FormularioDoCliente cliente={detalhe} aoSalvar={aoSalvar} />
      <ResumoDoCliente resumo={detalhe.resumo} />
      <HistoricoDoCliente hoje={detalhe.hoje} fuso={detalhe.fusoHorario} agendamentos={detalhe.agendamentos} />
      <Button variante="secundario" className="w-full text-danger" onClick={aoExcluir}>
        <Trash2 aria-hidden="true" className="h-4 w-4 text-danger" /> Excluir cliente
      </Button>
    </div>
  )
}

interface CorpoProps {
  estado: EstadoDoRecurso<ClienteDetalheDto>
  tentarDeNovo: () => Promise<void>
  aoSalvar: () => Promise<void>
  aoExcluir: () => void
}

function CorpoDoModal({ estado, tentarDeNovo, aoSalvar, aoExcluir }: CorpoProps) {
  if (estado.situacao === 'carregando') return <Skeleton className="h-40" />
  if (estado.situacao === 'erro') return <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />
  return <ConteudoDoCliente detalhe={estado.dados} aoSalvar={aoSalvar} aoExcluir={aoExcluir} />
}

/** Cliente aberto: edita nome e telefone, abre o histórico (agendamentos por mês), e pode excluir. */
export function ModalDeCliente({ cliente, aoFechar, aoAlterar }: ModalDeClienteProps) {
  const buscar = useCallback(() => buscarCliente(cliente.clienteId), [cliente.clienteId])
  const { estado, recarregar, tentarDeNovo } = useRecursoDoPainel(buscar)
  const [excluindo, definirExcluindo] = useState(false)
  const salvar = async () => {
    await Promise.all([recarregar(), aoAlterar()])
  }
  const excluir = async () => {
    await aoAlterar()
    aoFechar()
  }

  return (
    <>
      <Modal deCima titulo={cliente.nome} aoFechar={aoFechar}>
        <CorpoDoModal estado={estado} tentarDeNovo={tentarDeNovo} aoSalvar={salvar} aoExcluir={() => definirExcluindo(true)} />
      </Modal>
      {excluindo && <ModalDeExclusaoDeCliente cliente={cliente} aoFechar={() => definirExcluindo(false)} aoExcluir={excluir} />}
    </>
  )
}
