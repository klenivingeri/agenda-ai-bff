import { lerCorpoJson } from '../http/corpo.ts'
import { respostaJson } from '../http/respostas.ts'
import type { ExecutorDeRota } from '../http/roteador.ts'
import { criarCliente, detalharCliente, editarCliente, excluirCliente, listarClientes } from '../services/clientesAdmin.ts'
import { lerNumero } from '../services/leituraDeCampos.ts'
import { lerClientePedido } from '../services/validacaoCliente.ts'
import { autorizarPagina } from './autorizacao.ts'

const SO_DIGITOS = /^\d+$/

/** `?pagina=` ausente é a primeira; texto que não é número inteiro positivo dá 400. */
function lerPagina(texto: string | null): number {
  if (texto === null) return 1
  return lerNumero(SO_DIGITOS.test(texto) ? Number(texto) : texto, 'pagina', { minimo: 1, maximo: 100_000, inteiro: true })
}

/** GET /painel/clientes?busca=...&pagina=1: uma página de clientes, filtrada por nome ou telefone. Admin e gerente. */
export const consultarClientes: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'clientes')
  const parametros = new URL(contexto.requisicao.url).searchParams
  const pagina = lerPagina(parametros.get('pagina'))
  return respostaJson(await listarClientes(repositorios, membro.tenant, parametros.get('busca') ?? '', pagina, contexto.ambiente.dataEncryptionKey))
}

/** GET /painel/clientes/:clienteId: cliente, resumo e os agendamentos dos últimos 6 meses em diante. */
export const consultarCliente: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'clientes')
  return respostaJson(await detalharCliente(repositorios, membro.tenant, contexto.parametros.clienteId ?? '', contexto.ambiente.dataEncryptionKey, new Date()))
}

/** POST /painel/clientes { nome, telefone, email? }: cadastra um cliente novo. Admin e gerente. */
export const cadastrarCliente: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'clientes')
  const pedido = lerClientePedido(await lerCorpoJson(contexto.requisicao))
  return respostaJson(await criarCliente(repositorios, membro.tenant, pedido, contexto.ambiente.dataEncryptionKey, new Date()), 201)
}

/** PUT /painel/clientes/:clienteId { nome, telefone, email? }. */
export const editarDadosDoCliente: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'clientes')
  const pedido = lerClientePedido(await lerCorpoJson(contexto.requisicao))
  return respostaJson(await editarCliente(repositorios, membro.tenant, contexto.parametros.clienteId ?? '', pedido, contexto.ambiente.dataEncryptionKey))
}

/** DELETE /painel/clientes/:clienteId: só sem agendamento ativo. */
export const excluirDadosDoCliente: ExecutorDeRota = async (contexto) => {
  const { membro, repositorios } = await autorizarPagina(contexto, 'clientes')
  await excluirCliente(repositorios, membro.tenant, contexto.parametros.clienteId ?? '')
  return respostaJson({ ok: true })
}
