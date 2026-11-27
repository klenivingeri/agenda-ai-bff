import {
  LIMITES_AGENDAMENTO,
  type ItemDoPedidoDto,
  type PedidoAgendamentoDto,
  type PessoaDoPedidoDto,
} from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import { campoInvalido, lerLista, lerNumero, lerObjeto, lerTexto, lerTextoNoFormato, type Objeto } from '../leituraDeCampos.ts'

export const FORMATO_ID = /^[0-9a-f]{24}$/i
const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CABECALHO_CLIENTE = 'x-cliente-id'

/** ID gerado no navegador (UUID): é o segredo do cliente sem login. Vem no cabeçalho para nunca aparecer em URL. */
export function lerIdDoNavegador(requisicao: Request): string {
  const recebido = requisicao.headers.get(CABECALHO_CLIENTE)?.trim() ?? ''
  if (FORMATO_UUID.test(recebido)) return recebido.toLowerCase()
  throw new ErroHttp(400, 'CLIENTE_INVALIDO', `Cabeçalho ${CABECALHO_CLIENTE} inválido (recebido: ${JSON.stringify(recebido)}). Esperado: UUID gerado no navegador.`)
}

function lerRespostas(valor: unknown, campo: string): Record<string, number> {
  const objeto = lerObjeto(valor, campo)
  const posicao = { minimo: 0, maximo: 1000, inteiro: true }
  return Object.fromEntries(Object.entries(objeto).map(([pergunta, indice]) => [pergunta, lerNumero(indice, `${campo}.${pergunta}`, posicao)]))
}

export function lerItem(valor: unknown, campo: string): ItemDoPedidoDto {
  const item = lerObjeto(valor, campo)
  const servicoId = lerTextoNoFormato(item.servicoId, `${campo}.servicoId`, FORMATO_ID, 'id do serviço (24 caracteres hexadecimais)')
  return { servicoId: servicoId.toLowerCase(), respostas: lerRespostas(item.respostas ?? {}, `${campo}.respostas`) }
}

function lerPessoa(valor: unknown, campo: string): PessoaDoPedidoDto {
  const pessoa = lerObjeto(valor, campo)
  const itens = lerLista(pessoa.itens, `${campo}.itens`, LIMITES_AGENDAMENTO.itensPorPessoa)
  if (itens.length === 0) throw campoInvalido(`${campo}.itens`, 'lista vazia', 'ao menos um serviço por pessoa')
  return { nome: lerTexto(pessoa.nome, `${campo}.nome`, LIMITES_AGENDAMENTO.nomePessoa), itens: itens.map((item, i) => lerItem(item, `${campo}.itens[${i}]`)) }
}

function lerPessoas(valor: unknown): PessoaDoPedidoDto[] {
  const pessoas = lerLista(valor, 'pessoas', LIMITES_AGENDAMENTO.pessoas)
  if (pessoas.length === 0) throw campoInvalido('pessoas', 'lista vazia', 'ao menos uma pessoa com serviços')
  return pessoas.map((pessoa, i) => lerPessoa(pessoa, `pessoas[${i}]`))
}

export function lerTelefone(valor: unknown): string {
  const { telefoneMinimoDigitos: minimo, telefoneMaximoDigitos: maximo } = LIMITES_AGENDAMENTO
  return lerTextoNoFormato(valor, 'telefone', new RegExp(`^\\d{${minimo},${maximo}}$`), `só dígitos com código do país (${minimo} a ${maximo} dígitos)`)
}

export function lerInicio(valor: unknown): string {
  const data = typeof valor === 'string' ? new Date(valor) : null
  if (data && !Number.isNaN(data.getTime())) return data.toISOString()
  throw campoInvalido('inicio', valor, 'início em ISO 8601 (ex.: 2026-12-24T12:00:00.000Z)')
}

function lerBarbeiroOuNulo(valor: unknown): string | null {
  if (valor === null || valor === undefined) return null
  return lerTextoNoFormato(valor, 'barbeiroId', FORMATO_ID, 'id do barbeiro (24 caracteres hexadecimais) ou null').toLowerCase()
}

/** Corpo de `POST /agendamentos` já validado e normalizado (início em ISO UTC, ids em minúsculas). */
export function lerPedidoDeAgendamento(corpo: Objeto): PedidoAgendamentoDto {
  return {
    nome: lerTexto(corpo.nome, 'nome', LIMITES_AGENDAMENTO.nomeCliente),
    telefone: lerTelefone(corpo.telefone),
    inicio: lerInicio(corpo.inicio),
    barbeiroId: lerBarbeiroOuNulo(corpo.barbeiroId),
    pessoas: lerPessoas(corpo.pessoas),
  }
}
