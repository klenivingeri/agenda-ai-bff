import { useState } from 'react'
import type { ClientePainelDto, ClientesPaginaDto } from '../../../shared/clientes.ts'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { ListaDeClientes } from './clientes/ListaDeClientes.tsx'
import { ModalDeCliente } from './clientes/ModalDeCliente.tsx'
import { PaginacaoDeClientes } from './clientes/PaginacaoDeClientes.tsx'
import { useListaDeClientes } from './clientes/useListaDeClientes.ts'

interface PaginaProps {
  dados: ClientesPaginaDto
  filtrada: boolean
  aoAbrir: (cliente: ClientePainelDto) => void
  aoIrPara: (pagina: number) => void
}

function ClientesDaPagina({ dados, filtrada, aoAbrir, aoIrPara }: PaginaProps) {
  return (
    <>
      <ListaDeClientes clientes={dados.clientes} filtrada={filtrada} aoAbrir={aoAbrir} />
      <PaginacaoDeClientes pagina={dados.pagina} totalDePaginas={dados.totalDePaginas} total={dados.total} aoIrPara={aoIrPara} />
    </>
  )
}

/** Clientes da barbearia, 10 por página: busca por nome ou telefone, edição, histórico e exclusão. Admin e gerente. */
export function Clientes() {
  const { recurso, busca, filtrada, mudarBusca, irParaPagina } = useListaDeClientes()
  const [aberto, definirAberto] = useState<ClientePainelDto | null>(null)
  const { estado, recarregar, tentarDeNovo } = recurso

  return (
    <>
      <PageHeader titulo="Clientes" descricao="Quem já agendou: corrija nome e telefone e abra o histórico." />
      <CampoDeTexto rotulo="Buscar por nome ou telefone" type="search" autoComplete="off" value={busca} onChange={(e) => mudarBusca(e.target.value)} className="mb-4" />
      {estado.situacao === 'carregando' && <Skeleton className="h-16" />}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <ClientesDaPagina dados={estado.dados} filtrada={filtrada} aoAbrir={definirAberto} aoIrPara={irParaPagina} />}
      {aberto && <ModalDeCliente cliente={aberto} aoFechar={() => definirAberto(null)} aoAlterar={recarregar} />}
    </>
  )
}
