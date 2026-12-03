import {
  LIMITES_AGENDAMENTO,
  MAXIMO_DE_AGENDAMENTOS_DA_EQUIPE,
  type AgendamentoDaEquipePedidoDto,
  type EdicaoDeAgendamentoPedidoDto,
  type AgendamentosDaEquipePedidoDto,
  type BloqueioPedidoDto,
} from '../../../../shared/contracts.ts'
import { campoInvalido, lerLista, lerObjeto, lerTexto, lerTextoNoFormato, type Objeto } from '../leituraDeCampos.ts'
import { FORMATO_ID, lerItem, lerTelefone } from './validacaoPedido.ts'

/** ID do navegador (UUID) ou da conta Google (`conta-<uuid>`): os dois são `clienteId` válidos (shared/clientes.ts). */
const FORMATO_CLIENTE_ID = /^(conta-)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/
const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/

/** Sem telefone ainda é válido para a equipe (reserva para quem ela ainda não tem o contato); com telefone, o mesmo formato do site. */
function lerTelefoneOpcional(valor: unknown): string {
  return valor === undefined || valor === null || valor === '' ? '' : lerTelefone(valor)
}

/** Cliente já cadastrado que a equipe escolheu; sem ele o agendamento cria um cliente novo. */
function lerClienteOpcional(valor: unknown, campo: string): { clienteId?: string } {
  if (valor === undefined || valor === null) return {}
  return { clienteId: lerTextoNoFormato(valor, campo, FORMATO_CLIENTE_ID, 'ID do cliente cadastrado (UUID ou conta-UUID)') }
}

/** Data real de calendário: rejeita 2026-02-30, que o formato sozinho deixaria passar. */
function lerData(valor: unknown, campo: string): string {
  const data = lerTextoNoFormato(valor, campo, FORMATO_DATA, 'data "AAAA-MM-DD" no fuso da barbearia')
  if (new Date(`${data}T00:00:00Z`).toISOString().startsWith(data)) return data
  throw campoInvalido(campo, valor, 'data que existe no calendário')
}

function lerItens(valor: unknown, campo: string): AgendamentoDaEquipePedidoDto['itens'] {
  const itens = lerLista(valor, campo, LIMITES_AGENDAMENTO.itensPorPessoa)
  if (itens.length === 0) throw campoInvalido(campo, 'lista vazia', 'ao menos um serviço')
  return itens.map((item, i) => lerItem(item, `${campo}[${i}]`))
}

function lerEdicao(pedido: Objeto, campo: string): EdicaoDeAgendamentoPedidoDto {
  return {
    data: lerData(pedido.data, `${campo}.data`),
    hora: lerTextoNoFormato(pedido.hora, `${campo}.hora`, FORMATO_HORA, 'hora "HH:mm" no fuso da barbearia'),
    barbeiroId: lerTextoNoFormato(pedido.barbeiroId, `${campo}.barbeiroId`, FORMATO_ID, 'id do barbeiro (24 caracteres hexadecimais)').toLowerCase(),
    itens: lerItens(pedido.itens, `${campo}.itens`),
  }
}

function lerAgendamento(valor: unknown, campo: string): AgendamentoDaEquipePedidoDto {
  const pedido: Objeto = lerObjeto(valor, campo)
  return {
    nome: lerTexto(pedido.nome, `${campo}.nome`, LIMITES_AGENDAMENTO.nomeCliente),
    telefone: lerTelefoneOpcional(pedido.telefone),
    ...lerClienteOpcional(pedido.clienteId, `${campo}.clienteId`),
    ...lerEdicao(pedido, campo),
  }
}

/** Corpo de `PUT /painel/agendamentos/:codigo` já validado: os campos do "Agendar", menos nome e telefone (são do cliente). */
export function lerEdicaoDaEquipe(corpo: Objeto): EdicaoDeAgendamentoPedidoDto {
  return lerEdicao(corpo, 'corpo')
}

const FORMATO_HORA_CHEIA = /^([01]\d|2[0-3]):00$/

/** Corpo de `POST /painel/bloqueios` já validado: data real, hora cheia "HH:00" e, se vier, o id do barbeiro em minúsculas. */
export function lerBloqueio(corpo: Objeto): BloqueioPedidoDto {
  const barbeiroId = corpo.barbeiroId === undefined || corpo.barbeiroId === null ? undefined : lerTextoNoFormato(corpo.barbeiroId, 'barbeiroId', FORMATO_ID, 'id do barbeiro (24 caracteres hexadecimais)').toLowerCase()
  return {
    data: lerData(corpo.data, 'data'),
    hora: lerTextoNoFormato(corpo.hora, 'hora', FORMATO_HORA_CHEIA, 'hora cheia "HH:00" no fuso da barbearia'),
    ...(barbeiroId === undefined ? {} : { barbeiroId }),
  }
}

/** Corpo de `POST /painel/agendamentos` já validado: data e hora no formato certo, ids em minúsculas, telefone vazio ou só dígitos. */
export function lerPedidoDaEquipe(corpo: Objeto): AgendamentosDaEquipePedidoDto {
  const lista = lerLista(corpo.agendamentos, 'agendamentos', MAXIMO_DE_AGENDAMENTOS_DA_EQUIPE)
  if (lista.length === 0) throw campoInvalido('agendamentos', 'lista vazia', 'ao menos uma pessoa')
  return { agendamentos: lista.map((item, i) => lerAgendamento(item, `agendamentos[${i}]`)) }
}
