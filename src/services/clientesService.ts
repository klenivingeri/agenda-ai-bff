import type { ClienteDetalheDto, ClientePainelDto, ClientePedidoDto, ClientesPaginaDto } from '../../shared/clientes.ts'
import { clienteApi } from './apiClient.ts'

const caminhoDoCliente = (clienteId: string): string => `/painel/clientes/${encodeURIComponent(clienteId)}`

/** Uma página de clientes (a primeira é 1), filtrada por parte do nome ou do telefone. Admin e gerente; os outros papéis recebem `ErroDeApi` 403. */
export function buscarClientes(busca: string, pagina: number): Promise<ClientesPaginaDto> {
  const parametros = new URLSearchParams({ pagina: String(pagina) })
  if (busca.trim() !== '') parametros.set('busca', busca.trim())
  return clienteApi.chamar<ClientesPaginaDto>(`/painel/clientes?${parametros.toString()}`)
}

/** O cliente com o resumo e os agendamentos dos últimos 6 meses em diante. */
export function buscarCliente(clienteId: string): Promise<ClienteDetalheDto> {
  return clienteApi.chamar<ClienteDetalheDto>(caminhoDoCliente(clienteId))
}

/** Cadastra um cliente novo (nome, telefone e e-mail opcional). */
export function criarCliente(pedido: ClientePedidoDto): Promise<ClientePainelDto> {
  return clienteApi.chamar<ClientePainelDto>('/painel/clientes', { metodo: 'POST', corpo: pedido })
}

/** Troca nome, telefone e e-mail do cliente. */
export function editarCliente(clienteId: string, pedido: ClientePedidoDto): Promise<ClientePainelDto> {
  return clienteApi.chamar<ClientePainelDto>(caminhoDoCliente(clienteId), { metodo: 'PUT', corpo: pedido })
}

/** Só sem agendamento ativo: com algum, o servidor responde 409 explicando. */
export function excluirCliente(clienteId: string): Promise<{ ok: true }> {
  return clienteApi.chamar<{ ok: true }>(caminhoDoCliente(clienteId), { metodo: 'DELETE' })
}
