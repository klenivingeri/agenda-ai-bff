import { ObjectId } from '../models/objectId.ts'
import { MESES_COM_DETALHE_POR_DIA, type AtendimentosDoDiaDto, type AtendimentosDoMesDto, type EstatisticasDeServicosDto, type NomeDoServicoDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { AgendamentoDoc, EstatisticaMensalDoc, ServicoDoMesDoc } from '../models/documentos.ts'
import type { Repositorios } from '../repositories/contratos.ts'
import { dataLocalDe, instanteDeHoraLocal, somarDias } from './disponibilidade/tempoLocal.ts'

/** Até onde buscar concluídos com data futura: mais que a antecedência máxima de qualquer agendamento. */
const LIMITE_DE_DIAS_A_FRENTE = 366

/** Uma unidade atendida: um serviço de uma pessoa, no dia local em que o bloco começou. `barbeiroId` é de quem atendeu (nulo se foi liberado depois). */
export interface Atendimento {
  dia: string
  barbeiroId: string | null
  servicoId: string
  nome: string
  preco: number
}

/** Onde e quando o cálculo acontece: o dia de hoje e o fuso são os da barbearia, não os do servidor. */
interface Contexto {
  tenant: string
  hoje: string
  fuso: string
  agora: Date
}

const mesDe = (dia: string): string => dia.slice(0, 7)

/** `proximoMes('2026-12')` é '2027-01'. */
function proximoMes(mes: string): string {
  const [ano = 0, numero = 1] = mes.split('-').map(Number)
  const indice = ano * 12 + numero
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}`
}

/** Primeiro dia do mês de `meses` meses antes do mês de `hoje`. `primeiroDiaDoPeriodo('2026-11-22', 11)` é '2025-12-01'. */
export function primeiroDiaDoPeriodo(hoje: string, meses: number): string {
  const [ano = 0, mes = 1] = hoje.split('-').map(Number)
  const indice = ano * 12 + (mes - 1) - meses
  return `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}-01`
}

/**
 * Concluir não exige que o horário já tenha passado, então um concluído pode ter data futura. Ele conta (o serviço foi
 * feito) e entra no período de hoje, que é a última faixa dos gráficos.
 */
export function atendimentosDe(agendamentos: readonly AgendamentoDoc[], hoje: string, fuso: string): Atendimento[] {
  const diaLocal = (instante: Date): string => {
    const dia = dataLocalDe(instante.getTime(), fuso)
    return dia > hoje ? hoje : dia
  }
  return agendamentos
    .filter((agendamento) => agendamento.status === 'COMPLETED')
    .flatMap((agendamento) => agendamento.blocos)
    .flatMap((bloco) => bloco.servicos.map((servico) => ({ dia: diaLocal(bloco.inicio), barbeiroId: bloco.barbeiroId?.toHexString() ?? null, servicoId: servico.servicoId.toHexString(), nome: servico.nome, preco: servico.preco })))
}

/** O nome vem do último item (a lista chega do mais antigo ao mais novo), então um serviço renomeado aparece com o nome novo. */
export function nomesDosServicos(itens: readonly { servicoId: string; nome: string }[]): NomeDoServicoDto[] {
  const nomes = new Map<string, string>()
  for (const { servicoId, nome } of itens) nomes.set(servicoId, nome)
  return [...nomes].map(([servicoId, nome]) => ({ servicoId, nome }))
}

/** Uma linha por dia e serviço (só os que tiveram atendimento): a tela soma o período que o usuário escolher. */
export function contarPorDiaEServico(atendimentos: readonly Atendimento[]): AtendimentosDoDiaDto[] {
  const linhas = new Map<string, AtendimentosDoDiaDto>()
  for (const { dia, servicoId, preco } of atendimentos) {
    const chave = `${dia}|${servicoId}`
    const atual = linhas.get(chave) ?? { dia, servicoId, quantidade: 0, receita: 0 }
    linhas.set(chave, { ...atual, quantidade: atual.quantidade + 1, receita: atual.receita + preco })
  }
  return [...linhas.values()].sort((a, b) => a.dia.localeCompare(b.dia) || a.servicoId.localeCompare(b.servicoId))
}

/** Resumo de um mês: um item por serviço, com o nome do último atendimento do mês. */
function resumoDoMes(contexto: Contexto, mes: string, atendimentos: readonly Atendimento[]): EstatisticaMensalDoc {
  const porServico = new Map<string, ServicoDoMesDoc>()
  for (const { servicoId, nome, preco } of atendimentos) {
    const atual = porServico.get(servicoId) ?? { servicoId: new ObjectId(servicoId), nome, quantidade: 0, receita: 0 }
    porServico.set(servicoId, { ...atual, nome, quantidade: atual.quantidade + 1, receita: atual.receita + preco })
  }
  return { _id: new ObjectId(), tenant: contexto.tenant, mes, servicos: [...porServico.values()], fechadoEm: contexto.agora }
}

/**
 * Resumos dos meses fechados que ainda não existem: do primeiro pendente (ou do primeiro mês com atendimento, se
 * nunca se fechou nada) até o mês anterior ao de hoje. Meses sem atendimento saem vazios, para ficarem marcados como fechados.
 */
function resumosPendentes(contexto: Contexto, atendimentos: readonly Atendimento[], primeiroPendente: string | null): EstatisticaMensalDoc[] {
  const mesAtual = mesDe(contexto.hoje)
  const fechados = atendimentos.filter((item) => mesDe(item.dia) < mesAtual)
  const primeiro = primeiroPendente ?? fechados.map((item) => mesDe(item.dia)).sort()[0]
  const resumos: EstatisticaMensalDoc[] = []
  for (let mes = primeiro; mes !== undefined && mes < mesAtual; mes = proximoMes(mes)) {
    resumos.push(resumoDoMes(contexto, mes, fechados.filter((item) => mesDe(item.dia) === mes)))
  }
  return resumos
}

/**
 * Garante o resumo de todo mês já encerrado e devolve todos. No dia a dia só lê a lista de resumos; os agendamentos
 * só são lidos quando algum mês acabou de fechar (ou, na primeira vez, todo o histórico).
 */
async function fecharMesesPendentes(repositorios: Repositorios, contexto: Contexto): Promise<EstatisticaMensalDoc[]> {
  const { tenant, hoje, fuso } = contexto
  const mensais = await repositorios.estatisticas.listarMensais(tenant)
  const ultimo = mensais.at(-1)?.mes
  const primeiroPendente = ultimo === undefined ? null : proximoMes(ultimo)
  const mesAtual = mesDe(hoje)
  if (primeiroPendente !== null && primeiroPendente >= mesAtual) return mensais
  const de = primeiroPendente === null ? new Date(0) : new Date(instanteDeHoraLocal(`${primeiroPendente}-01`, 0, fuso))
  const brutos = await repositorios.agenda.listarNoPeriodo(tenant, de, new Date(instanteDeHoraLocal(`${mesAtual}-01`, 0, fuso)))
  const novos = resumosPendentes(contexto, atendimentosDe(brutos, hoje, fuso), primeiroPendente)
  await repositorios.estatisticas.fecharMeses(novos)
  return [...mensais, ...novos]
}

const linhasDosMeses = (mensais: readonly EstatisticaMensalDoc[]): AtendimentosDoMesDto[] =>
  mensais.flatMap(({ mes, servicos }) => [...servicos].map((item) => ({ mes, servicoId: item.servicoId.toHexString(), quantidade: item.quantidade, receita: item.receita })).sort((a, b) => a.servicoId.localeCompare(b.servicoId)))

/**
 * Estatísticas dos serviços: `agendamentos` são os dos últimos `MESES_COM_DETALHE_POR_DIA` meses (contados dia a dia,
 * só `COMPLETED`) e `mensais` os resumos dos meses fechados (só os anteriores ao detalhe entram, para não contar duas vezes).
 * Exemplo: sem agendamentos nem resumos, `dias` e `meses` vêm vazios e `desde` é o início do detalhe.
 */
export function calcularEstatisticasDeServicos(agendamentos: readonly AgendamentoDoc[], mensais: readonly EstatisticaMensalDoc[], hoje: string, fuso: string): EstatisticasDeServicosDto {
  const desdeDoDetalhe = primeiroDiaDoPeriodo(hoje, MESES_COM_DETALHE_POR_DIA - 1)
  const antigos = mensais.filter((item) => item.mes < mesDe(desdeDoDetalhe))
  const atendimentos = atendimentosDe(agendamentos, hoje, fuso).filter((item) => item.dia >= desdeDoDetalhe)
  const nomes = [...antigos.flatMap((item) => item.servicos.map((servico) => ({ servicoId: servico.servicoId.toHexString(), nome: servico.nome }))), ...atendimentos]
  const primeiroMes = antigos[0]?.mes
  return {
    hoje,
    desde: primeiroMes === undefined ? desdeDoDetalhe : `${primeiroMes}-01`,
    desdeDoDetalhe,
    servicos: nomesDosServicos(nomes),
    dias: contarPorDiaEServico(atendimentos),
    meses: linhasDosMeses(antigos),
  }
}

/** Fuso e dia de hoje da barbearia: as estatísticas contam os dias no relógio dela, não no do servidor. */
export async function fusoEHoje(repositorios: Repositorios, tenant: string, agora: Date): Promise<{ fuso: string; hoje: string }> {
  const configuracao = await repositorios.configuracoes.buscar(tenant)
  if (!configuracao) throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem configuração. Rode o script tenant:criar.`)
  return { fuso: configuracao.fusoHorario, hoje: dataLocalDe(agora.getTime(), configuracao.fusoHorario) }
}

/** Agendamentos dos últimos `MESES_COM_DETALHE_POR_DIA` meses (e os de data futura), de qualquer status. */
export function listarDoDetalhe(repositorios: Repositorios, tenant: string, hoje: string, fuso: string): Promise<AgendamentoDoc[]> {
  const de = new Date(instanteDeHoraLocal(primeiroDiaDoPeriodo(hoje, MESES_COM_DETALHE_POR_DIA - 1), 0, fuso))
  const ate = new Date(instanteDeHoraLocal(somarDias(hoje, LIMITE_DE_DIAS_A_FRENTE), 0, fuso))
  return repositorios.agenda.listarNoPeriodo(tenant, de, ate)
}

/** Fecha os meses pendentes, lê os agendamentos do detalhe por dia e calcula. */
export async function estatisticasDeServicos(repositorios: Repositorios, tenant: string, agora: Date): Promise<EstatisticasDeServicosDto> {
  const { fuso, hoje } = await fusoEHoje(repositorios, tenant, agora)
  const mensais = await fecharMesesPendentes(repositorios, { tenant, hoje, fuso, agora })
  return calcularEstatisticasDeServicos(await listarDoDetalhe(repositorios, tenant, hoje, fuso), mensais, hoje, fuso)
}
