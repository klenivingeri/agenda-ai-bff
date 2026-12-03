import { randomUUID } from 'node:crypto'
import { ObjectId } from '../../models/objectId.ts'
import type { AgendamentoDaEquipePedidoDto, AgendamentosDaEquipePedidoDto, AgendamentosDaEquipeRespostaDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, MembroEquipeDoc, ServicoDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { cifrar, comTelefoneHash, decifrar, hashDoTelefone } from '../cifra.ts'
import { calcularReserva, type ReservaCalculada } from './calculoReserva.ts'
import { instanteDeHoraLocal } from '../disponibilidade/tempoLocal.ts'
import { janelaDoDia, montarBlocos, type DependenciasDaReserva } from './criarAgendamento.ts'

const MS_POR_MINUTO = 60_000
const MAXIMO_DE_TENTATIVAS_DO_CODIGO = 5

/** Uma pessoa do pedido já resolvida: barbeiro do cadastro, duração e preço do catálogo e o intervalo que ela ocupa. */
export interface Planejado {
  pedido: AgendamentoDaEquipePedidoDto
  barbeiro: MembroEquipeDoc
  reserva: ReservaCalculada
  inicioMs: number
  fimMs: number
}

interface Intervalo {
  barbeiroId: string | null
  inicio: number
  fim: number
}

function barbeiroForaDaAgenda(indice: number, pedido: AgendamentoDaEquipePedidoDto): ErroHttp {
  return new ErroHttp(404, 'BARBEIRO_NAO_ENCONTRADO', `Pessoa ${indice + 1} (${pedido.nome}): barbeiro ${JSON.stringify(pedido.barbeiroId)} não atende nesta barbearia (recebido: id fora dos barbeiros ativos que atendem).`)
}

interface Catalogos {
  barbeiros: ReadonlyMap<string, MembroEquipeDoc>
  servicos: ReadonlyMap<string, ServicoDoc>
  fuso: string
}

export function planejar(pedido: AgendamentoDaEquipePedidoDto, indice: number, { barbeiros, servicos, fuso }: Catalogos): Planejado {
  const barbeiro = barbeiros.get(pedido.barbeiroId)
  if (!barbeiro) throw barbeiroForaDaAgenda(indice, pedido)
  const reserva = calcularReserva([{ nome: pedido.nome, itens: pedido.itens }], servicos)
  const [hora = 0, minuto = 0] = pedido.hora.split(':').map(Number)
  const inicioMs = instanteDeHoraLocal(pedido.data, hora * 60 + minuto, fuso)
  return { pedido, barbeiro, reserva, inicioMs, fimMs: inicioMs + reserva.duracaoMin * MS_POR_MINUTO }
}

const intervaloDoPlano = (plano: Planejado): Intervalo => ({ barbeiroId: plano.barbeiro._id.toHexString(), inicio: plano.inicioMs, fim: plano.fimMs })

export const batemComOPlano = (plano: Planejado, outros: readonly Intervalo[]): boolean =>
  outros.some((outro) => outro.barbeiroId === plano.barbeiro._id.toHexString() && outro.inicio < plano.fimMs && outro.fim > plano.inicioMs)

function horarioOcupado(indice: number, plano: Planejado, criadosAntes: number): ErroHttp {
  const quem = indice > 0 ? `${plano.pedido.nome}: esse` : 'Esse'
  const depois = criadosAntes > 0 ? ` Os ${criadosAntes} anteriores já foram criados.` : ''
  return new ErroHttp(409, 'HORARIO_INDISPONIVEL', `${quem} horário já está ocupado. Escolha outro horário.${depois}`)
}

/** Confere tudo antes de gravar qualquer coisa: o barbeiro não pode ter outro agendamento no horário, nem duas pessoas do mesmo pedido. */
async function exigirSemConflitos(tenant: string, planos: readonly Planejado[], fuso: string, repositorios: Repositorios): Promise<void> {
  const janelas = planos.map((plano) => janelaDoDia(plano.inicioMs, fuso))
  const de = new Date(Math.min(...janelas.map((janela) => janela.de.getTime())))
  const ate = new Date(Math.max(...janelas.map((janela) => janela.ate.getTime())))
  const existentes = (await repositorios.agenda.listarOcupacoes(tenant, de, ate)).map((ocupacao) => ({ barbeiroId: ocupacao.barbeiroId, inicio: ocupacao.inicio.getTime(), fim: ocupacao.fim.getTime() }))
  planos.forEach((plano, indice) => {
    if (batemComOPlano(plano, [...existentes, ...planos.slice(0, indice).map(intervaloDoPlano)])) throw horarioOcupado(indice, plano, 0)
  })
}

function documentoDoAgendamento(tenant: string, clienteId: string, codigo: string, plano: Planejado, agora: Date): AgendamentoDoc {
  return {
    _id: new ObjectId(),
    tenant,
    codigo,
    clienteId,
    status: 'CONFIRMED',
    blocos: montarBlocos(plano.inicioMs, plano.reserva, plano.barbeiro._id),
    duracaoMin: plano.reserva.duracaoMin,
    preco: plano.reserva.preco,
    criadoEm: agora,
  }
}

/** Mesmo nome (sem diferenciar caixa) e mesmo telefone: é o mesmo cliente digitado de novo. Sem telefone não dá para afirmar, então nunca casa. */
async function clienteComOsMesmosDados(tenant: string, pedido: AgendamentoDaEquipePedidoDto, dependencias: DependenciasDaReserva): Promise<string | null> {
  if (pedido.telefone === '') return null
  const { repositorios, chaveDeDados } = dependencias
  const nome = pedido.nome.trim().toLowerCase()
  const telefoneHash = hashDoTelefone(pedido.telefone, chaveDeDados)
  if (!telefoneHash) return null
  // Só os candidatos pelo índice do telefone (mais os cadastros ainda sem índice); o telefone decifrado confirma.
  const clientes = await repositorios.clientes.listarPorTelefone(tenant, telefoneHash)
  const igual = clientes.find((cliente) => cliente.nome.trim().toLowerCase() === nome && decifrar(cliente.telefoneCifrado, chaveDeDados) === pedido.telefone)
  return igual?.clienteId ?? null
}

/**
 * O cliente do agendamento: o que a equipe escolheu na lista (se ainda existe nesta barbearia), o que já tem o mesmo nome e
 * telefone, ou um novo, com ID novo, porque não existe navegador por trás de quem a equipe agenda. Devolve o `clienteId`.
 */
async function clienteDoAgendamento(tenant: string, pedido: AgendamentoDaEquipePedidoDto, dependencias: DependenciasDaReserva): Promise<string> {
  const { repositorios, chaveDeDados, agora } = dependencias
  if (pedido.clienteId && (await repositorios.clientes.buscarPorClienteId(tenant, pedido.clienteId))) return pedido.clienteId
  const existente = await clienteComOsMesmosDados(tenant, pedido, dependencias)
  if (existente) return existente
  const clienteId = randomUUID()
  await repositorios.clientes.salvar({ _id: new ObjectId(), tenant, clienteId, nome: pedido.nome, telefoneCifrado: cifrar(pedido.telefone, chaveDeDados), ...comTelefoneHash(pedido.telefone, chaveDeDados), criadoEm: agora })
  return clienteId
}

/** Grava a pessoa e devolve o código curto. A decisão final de "está livre" é do repositório, dentro da transação. */
async function gravarPessoa(membro: MembroEquipeDoc, plano: Planejado, indice: number, fuso: string, dependencias: DependenciasDaReserva): Promise<string> {
  const clienteId = await clienteDoAgendamento(membro.tenant, plano.pedido, dependencias)
  const { de, ate } = janelaDoDia(plano.inicioMs, fuso)
  for (let tentativa = 0; tentativa < MAXIMO_DE_TENTATIVAS_DO_CODIGO; tentativa += 1) {
    const montado: { agendamento: AgendamentoDoc | null } = { agendamento: null }
    const resultado = await dependencias.repositorios.agenda.criarSeLivre(membro.tenant, { de, ate }, (ocupacoes) => {
      const livre = !batemComOPlano(plano, ocupacoes.map((ocupacao) => ({ barbeiroId: ocupacao.barbeiroId, inicio: ocupacao.inicio.getTime(), fim: ocupacao.fim.getTime() })))
      montado.agendamento = livre ? documentoDoAgendamento(membro.tenant, clienteId, dependencias.sortearCodigo(), plano, dependencias.agora) : null
      return montado.agendamento
    })
    if (resultado === 'OCUPADO') throw horarioOcupado(indice, plano, indice)
    if (resultado === 'CRIADO' && montado.agendamento) return montado.agendamento.codigo
  }
  throw new ErroHttp(503, 'CODIGO_INDISPONIVEL', `Não foi possível gerar um código de agendamento depois de ${MAXIMO_DE_TENTATIVAS_DO_CODIGO} tentativas. Tente de novo.`)
}

/** Barbeiros que atendem, serviços ativos e o fuso da barbearia: o que a equipe precisa para planejar um horário. */
export async function carregarCatalogos(tenant: string, repositorios: Repositorios): Promise<Catalogos> {
  const [configuracao, barbeiros, servicosAtivos] = await Promise.all([
    repositorios.configuracoes.buscar(tenant),
    repositorios.equipe.listarBarbeirosAtivos(tenant),
    repositorios.catalogo.listarServicosAtivos(tenant),
  ])
  if (!configuracao) throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem configuração. Rode o script tenant:criar.`)
  return {
    barbeiros: new Map(barbeiros.map((barbeiro) => [barbeiro._id.toHexString(), barbeiro])),
    servicos: new Map(servicosAtivos.map((servico) => [servico._id.toHexString(), servico])),
    fuso: configuracao.fusoHorario,
  }
}

/**
 * Agendamentos que a equipe marca em qualquer dia e horário (evento, grupo): cada pessoa vira um agendamento já confirmado,
 * com o barbeiro escolhido. Fora do fluxo do site: ignora o prazo (`diasParaAgendar`), o expediente, as folgas e o limite de
 * agendamentos por cliente. Só não deixa o barbeiro ficar com dois agendamentos ao mesmo tempo. Duração e preço vêm do catálogo.
 */
export async function criarAgendamentosDaEquipe(membro: MembroEquipeDoc, pedido: AgendamentosDaEquipePedidoDto, dependencias: DependenciasDaReserva): Promise<AgendamentosDaEquipeRespostaDto> {
  const { repositorios } = dependencias
  const catalogos = await carregarCatalogos(membro.tenant, repositorios)
  const planos = pedido.agendamentos.map((item, indice) => planejar(item, indice, catalogos))
  await exigirSemConflitos(membro.tenant, planos, catalogos.fuso, repositorios)
  const codigos: string[] = []
  for (const [indice, plano] of planos.entries()) codigos.push(await gravarPessoa(membro, plano, indice, catalogos.fuso, dependencias))
  return { codigos }
}
