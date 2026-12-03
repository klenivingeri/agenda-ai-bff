import { randomUUID } from 'node:crypto'
import { STATUS_QUE_OCUPAM_AGENDA, type StatusAgendamento } from '../../../shared/contracts.ts'
import {
  CLIENTES_POR_PAGINA,
  primeiroDiaDoPeriodo,
  type AgendamentoDoClienteDto,
  type ClienteDetalheDto,
  type ClientesPaginaDto,
  type ClientePainelDto,
  type ClientePedidoDto,
  type ResumoDoClienteDto,
} from '../../../shared/clientes.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { ObjectId } from '../models/objectId.ts'
import type { ClienteDoc } from '../models/documentos.ts'
import { inicioDoAgendamento } from '../repositories/ocupacoes.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { cifrar, comTelefoneHash, decifrar } from './cifra.ts'
import { clienteVerificado } from './cliente/verificacao.ts'
import { buscarConfiguracaoDoTenant } from './configuracaoAdmin.ts'
import { dataLocalDe, instanteDeHoraLocal } from './disponibilidade/tempoLocal.ts'

const apenasDigitos = (texto: string): string => texto.replace(/\D/g, '')

/** Busca que parece telefone: só dígitos e os símbolos que se digitam num número, como "(11) 91111-2". */
const PARECE_TELEFONE = /^[\d\s()+-]+$/

function paraClienteDto(cliente: ClienteDoc, chave: string | undefined): ClientePainelDto {
  return {
    clienteId: cliente.clienteId,
    nome: cliente.nome,
    telefone: decifrar(cliente.telefoneCifrado, chave),
    email: cliente.emailCifrado ? decifrar(cliente.emailCifrado, chave) : '',
    verificado: clienteVerificado(cliente),
    criadoEm: cliente.criadoEm.toISOString(),
  }
}

/** Casa por parte do nome (sem diferenciar caixa); se a busca parece um telefone, também por parte do telefone (só pelos dígitos). */
function combinaComBusca(cliente: ClientePainelDto, busca: string): boolean {
  const termo = busca.trim().toLowerCase()
  if (termo === '') return true
  if (cliente.nome.toLowerCase().includes(termo)) return true
  return PARECE_TELEFONE.test(termo) && cliente.telefone.includes(apenasDigitos(termo))
}

const porNome = (a: { nome: string }, b: { nome: string }): number => a.nome.localeCompare(b.nome, 'pt-BR')

function paginaAjustada(total: number, pagina: number): { atual: number; totalDePaginas: number } {
  const totalDePaginas = Math.max(1, Math.ceil(total / CLIENTES_POR_PAGINA))
  return { atual: Math.min(Math.max(1, pagina), totalDePaginas), totalDePaginas }
}

/** Busca que parece telefone: o telefone é cifrado no banco, então se decifra de todos para comparar (busca rara, poucos clientes por barbearia). */
async function listarDecifrando(repositorios: Repositorios, tenant: string, busca: string, pagina: number, chave: string | undefined): Promise<ClientesPaginaDto> {
  const docs = (await repositorios.clientes.listar(tenant)).sort(porNome)
  const filtrados = docs.filter((doc) => combinaComBusca(paraClienteDto(doc, chave), busca))
  const { atual, totalDePaginas } = paginaAjustada(filtrados.length, pagina)
  const inicio = (atual - 1) * CLIENTES_POR_PAGINA
  const clientes = filtrados.slice(inicio, inicio + CLIENTES_POR_PAGINA).map((doc) => paraClienteDto(doc, chave))
  return { clientes, pagina: atual, totalDePaginas, total: filtrados.length }
}

/** Sem busca, ou busca por nome: o banco filtra, ordena e entrega só a página (e só dela se decifra o telefone). */
async function listarNoBanco(repositorios: Repositorios, tenant: string, busca: string, pagina: number, chave: string | undefined): Promise<ClientesPaginaDto> {
  const total = await repositorios.clientes.contar(tenant, busca)
  const { atual, totalDePaginas } = paginaAjustada(total, pagina)
  const docs = await repositorios.clientes.listarPagina(tenant, busca, CLIENTES_POR_PAGINA, (atual - 1) * CLIENTES_POR_PAGINA)
  return { clientes: docs.map((doc) => paraClienteDto(doc, chave)), pagina: atual, totalDePaginas, total }
}

/**
 * Uma página de clientes em ordem alfabética, filtrados pela busca. Por nome (ou sem busca) tudo acontece no banco; só a busca
 * que parece telefone decifra os cadastros para comparar. Página fora do alcance volta ajustada à última.
 */
export async function listarClientes(repositorios: Repositorios, tenant: string, busca: string, pagina: number, chave: string | undefined): Promise<ClientesPaginaDto> {
  const termo = busca.trim()
  if (termo !== '' && PARECE_TELEFONE.test(termo)) return listarDecifrando(repositorios, tenant, termo, pagina, chave)
  return listarNoBanco(repositorios, tenant, termo, pagina, chave)
}

async function exigirCliente(repositorios: Repositorios, tenant: string, clienteId: string): Promise<ClienteDoc> {
  const cliente = await repositorios.clientes.buscarPorClienteId(tenant, clienteId)
  if (cliente) return cliente
  throw new ErroHttp(404, 'CLIENTE_NAO_ENCONTRADO', `Cliente não encontrado (recebido: ${JSON.stringify(clienteId)}). Esperado: um cliente desta barbearia.`)
}

/** Resumo de todos os status, somado pelo banco: `contagem` tem só os status que existem. */
function resumir(contagem: Partial<Record<StatusAgendamento, number>>): ResumoDoClienteDto {
  const total = Object.values(contagem).reduce((soma, quantidade) => soma + quantidade, 0)
  return { total, concluidos: contagem.COMPLETED ?? 0, faltas: contagem.NO_SHOW ?? 0, cancelados: contagem.CANCELLED ?? 0 }
}

/**
 * Agendamentos de qualquer status a partir do primeiro mês do calendário, do mais recente para o mais antigo.
 * Sem limite no fim: agendamento futuro também é agendamento do mês dele.
 */
async function agendamentosDoPeriodo(repositorios: Repositorios, tenant: string, clienteId: string, hoje: string, fuso: string): Promise<AgendamentoDoClienteDto[]> {
  const desde = new Date(instanteDeHoraLocal(primeiroDiaDoPeriodo(hoje), 0, fuso))
  const agendamentos = await repositorios.agenda.listarDoClienteDesde(tenant, clienteId, desde)
  return agendamentos.map((item) => ({ inicio: inicioDoAgendamento(item).toISOString(), status: item.status }))
}

/** O cliente com o resumo (todos os status) e os agendamentos dos últimos 6 meses em diante: o banco conta e limita, o histórico inteiro não é lido. */
export async function detalharCliente(repositorios: Repositorios, tenant: string, clienteId: string, chave: string | undefined, agora: Date): Promise<ClienteDetalheDto> {
  const cliente = await exigirCliente(repositorios, tenant, clienteId)
  const { fusoHorario } = await buscarConfiguracaoDoTenant(repositorios.configuracoes, tenant)
  const hoje = dataLocalDe(agora.getTime(), fusoHorario)
  const [contagem, agendamentos] = await Promise.all([
    repositorios.agenda.contarDoClientePorStatus(tenant, clienteId),
    agendamentosDoPeriodo(repositorios, tenant, clienteId, hoje, fusoHorario),
  ])
  return { ...paraClienteDto(cliente, chave), hoje, fusoHorario, resumo: resumir(contagem), agendamentos }
}

/** Cadastra um cliente novo (nome, telefone e e-mail opcional) com ID próprio: não existe navegador por trás dele. Telefone e e-mail ficam cifrados. */
export async function criarCliente(repositorios: Repositorios, tenant: string, pedido: ClientePedidoDto, chave: string | undefined, agora: Date): Promise<ClientePainelDto> {
  const cliente: ClienteDoc = {
    _id: new ObjectId(), tenant, clienteId: randomUUID(), nome: pedido.nome, telefoneCifrado: cifrar(pedido.telefone, chave),
    ...comTelefoneHash(pedido.telefone, chave),
    ...(pedido.email ? { emailCifrado: cifrar(pedido.email, chave) } : {}), criadoEm: agora,
  }
  await repositorios.clientes.salvar(cliente)
  return paraClienteDto(cliente, chave)
}

/** Cifra de novo só o que mudou: cada cifra tem IV novo, e regravar o mesmo valor trocaria o texto sem motivo. */
function cifrarSeMudou(novo: string, atual: string, cifradoAtual: string | undefined, chave: string | undefined): string | undefined {
  if (novo === '') return undefined
  return novo === atual && cifradoAtual ? cifradoAtual : cifrar(novo, chave)
}

/** Troca nome, telefone e e-mail (vazio apaga o e-mail). Telefone e e-mail ficam cifrados. */
export async function editarCliente(repositorios: Repositorios, tenant: string, clienteId: string, pedido: ClientePedidoDto, chave: string | undefined): Promise<ClientePainelDto> {
  const cliente = await exigirCliente(repositorios, tenant, clienteId)
  const atual = paraClienteDto(cliente, chave)
  const { emailCifrado, ...resto } = cliente
  const email = cifrarSeMudou(pedido.email, atual.email, emailCifrado, chave)
  const telefoneCifrado = cifrarSeMudou(pedido.telefone, atual.telefone, cliente.telefoneCifrado, chave) ?? cliente.telefoneCifrado
  // Telefone vazio mantém o antigo (acima), e com ele o índice antigo; telefone novo troca o índice junto.
  const atualizado: ClienteDoc = { ...resto, nome: pedido.nome, telefoneCifrado, ...comTelefoneHash(pedido.telefone, chave), ...(email ? { emailCifrado: email } : {}) }
  await repositorios.clientes.salvar(atualizado)
  return paraClienteDto(atualizado, chave)
}

/**
 * Apaga o cadastro (nome e telefone). Com agendamento ainda ativo não apaga: cancele ou conclua antes.
 * O histórico dos agendamentos antigos fica, e a agenda mostra "Cliente" no lugar do nome.
 */
export async function excluirCliente(repositorios: Repositorios, tenant: string, clienteId: string): Promise<void> {
  await exigirCliente(repositorios, tenant, clienteId)
  const ativos = (await repositorios.agenda.listarDoCliente(tenant, clienteId)).filter((item) => STATUS_QUE_OCUPAM_AGENDA.includes(item.status))
  if (ativos.length === 0) return repositorios.clientes.remover(tenant, clienteId)
  throw new ErroHttp(409, 'CLIENTE_COM_AGENDAMENTO_ATIVO', `Cliente com ${ativos.length} agendamento(s) ativo(s) (recebido: ${ativos.map((item) => item.codigo).join(', ')}). Esperado: nenhum. Cancele ou conclua antes de excluir.`)
}
