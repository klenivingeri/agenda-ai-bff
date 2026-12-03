import { useState } from 'react'
import { UserPlus } from 'lucide-react'
import type { ClientePainelDto, ClientesPaginaDto } from '../../../shared/clientes.ts'
import { Button } from '@/components/ui/Button.tsx'
import { ErrorState } from '@/components/ui/ErrorState.tsx'
import { CampoDeTexto } from '@/components/ui/Field.tsx'
import { PageHeader } from '@/components/ui/PageHeader.tsx'
import { Skeleton } from '@/components/ui/Skeleton.tsx'
import { ListaDeClientes } from './clientes/ListaDeClientes.tsx'
import { ModalDeCliente } from './clientes/ModalDeCliente.tsx'
import { ModalDeNovoCliente } from './clientes/ModalDeNovoCliente.tsx'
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
  const [cadastrando, definirCadastrando] = useState(false)
  const { estado, recarregar, tentarDeNovo } = recurso

  return (
    <>
      <PageHeader titulo="Clientes" descricao="Cadastre clientes, corrija nome, telefone e e-mail e abra o histórico." acoes={<Button variante="fantasma" tamanho="icone" aria-label="Novo cliente" title="Novo cliente" onClick={() => definirCadastrando(true)}><UserPlus aria-hidden="true" className="h-5 w-5" /></Button>} />
      <CampoDeTexto rotulo="Buscar por nome ou telefone" type="search" autoComplete="off" value={busca} onChange={(e) => mudarBusca(e.target.value)} className="mb-4" />
      {estado.situacao === 'carregando' && <Skeleton className="h-16" />}
      {estado.situacao === 'erro' && <ErrorState mensagem={estado.mensagem} aoTentarDeNovo={() => void tentarDeNovo()} />}
      {estado.situacao === 'pronto' && <ClientesDaPagina dados={estado.dados} filtrada={filtrada} aoAbrir={definirAberto} aoIrPara={irParaPagina} />}
      {cadastrando && <ModalDeNovoCliente aoFechar={() => definirCadastrando(false)} aoAlterar={recarregar} />}
      {aberto && <ModalDeCliente cliente={aberto} aoFechar={() => definirAberto(null)} aoAlterar={recarregar} />}
    </>
  )
}
