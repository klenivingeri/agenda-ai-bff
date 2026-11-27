import { type DiaDeHorariosDto, type HorariosLivresDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { ConfiguracaoDoc, MembroEquipeDoc } from '../models/documentos.ts'
import type { Ocupacao, Repositorios } from '../repositories/contratos.ts'
import { liberarHorariosSemContato } from './agendamento/prazoDeLiberacao.ts'
import { montarAgendaDoDia } from './disponibilidade/agendaDoDia.ts'
import { calcularHorariosDoDia } from './disponibilidade/motor.ts'
import { dataLocalDe, instanteDeHoraLocal, minutosEmHora, minutosLocaisDe, somarDias } from './disponibilidade/tempoLocal.ts'
import type { RegrasDeHorario } from './disponibilidade/tipos.ts'

export interface PedidoDeHorarios {
  /** Duração total: soma dos serviços escolhidos, já com as respostas dos questionários. */
  duracaoMin: number
  /** Só vale quando a barbearia deixa o cliente escolher. */
  barbeiroId: string | null
}

export function regrasDaConfiguracao(configuracao: ConfiguracaoDoc): RegrasDeHorario {
  return {
    estilo: configuracao.estiloHorarios,
    grade: configuracao.grade,
    intervaloMin: configuracao.intervaloAtendimentoMin,
    modo: configuracao.modoAgenda,
    janelaHoras: configuracao.janelaSequencia,
  }
}

/** Escolhe quem atende: o barbeiro pedido (se a barbearia deixa escolher) ou todos os que atendem. */
export function selecionarBarbeiros(barbeiros: MembroEquipeDoc[], configuracao: ConfiguracaoDoc, barbeiroId: string | null): MembroEquipeDoc[] {
  if (barbeiroId === null) return barbeiros
  if (!configuracao.clienteEscolheBarbeiro) {
    throw new ErroHttp(400, 'BARBEIRO_NAO_ESCOLHIVEL', `Esta barbearia não deixa escolher o barbeiro (recebido: ${JSON.stringify(barbeiroId)}). Esperado: pedido sem barbeiro.`)
  }
  const escolhido = barbeiros.filter((barbeiro) => barbeiro._id.toHexString() === barbeiroId)
  if (escolhido.length > 0) return escolhido
  throw new ErroHttp(404, 'BARBEIRO_NAO_ENCONTRADO', `Barbeiro ${JSON.stringify(barbeiroId)} não atende nesta barbearia.`)
}

export interface ContextoDeHorarios {
  barbeiros: MembroEquipeDoc[]
  ocupacoes: Ocupacao[]
  regras: RegrasDeHorario
  fuso: string
  agora: number
  mostrarBarbeiros: boolean
}

export function calcularDia(data: string, duracaoMin: number, contexto: ContextoDeHorarios): DiaDeHorariosDto {
  const { barbeiros, ocupacoes, regras, fuso, agora, mostrarBarbeiros } = contexto
  const agendas = barbeiros.flatMap((barbeiro) => montarAgendaDoDia(barbeiro, { data, fuso }, ocupacoes) ?? [])
  const aPartirDe = data === dataLocalDe(agora, fuso) ? minutosLocaisDe(agora, fuso) : -Infinity
  const horarios = calcularHorariosDoDia(agendas, duracaoMin, regras, aPartirDe).map(({ inicio, barbeiroIds }) => ({
    inicio: new Date(instanteDeHoraLocal(data, inicio, fuso)).toISOString(),
    hora: minutosEmHora(inicio),
    barbeiroIds: mostrarBarbeiros ? barbeiroIds : [],
  }))
  return { data, horarios }
}

/**
 * Horários livres de hoje e dos próximos dias (`diasParaAgendar`, 7 por padrão) para a duração pedida (docs/explore.md, 2.2).
 * `agora` entra por parâmetro para o teste fixar o relógio. Horário que já passou hoje não aparece.
 */
export async function listarHorariosLivres(tenant: string, pedido: PedidoDeHorarios, agora: Date, repositorios: Repositorios): Promise<HorariosLivresDto> {
  const [configuracao, atendem] = await Promise.all([repositorios.configuracoes.buscar(tenant), repositorios.equipe.listarBarbeirosAtivos(tenant)])
  if (!configuracao) throw new ErroHttp(404, 'TENANT_SEM_CONFIGURACAO', `Barbearia ${JSON.stringify(tenant)} sem configuração. Rode o script tenant:criar.`)
  await liberarHorariosSemContato(tenant, configuracao, agora, repositorios)
  const { fusoHorario: fuso } = configuracao
  const primeiro = dataLocalDe(agora.getTime(), fuso)
  const datas = Array.from({ length: configuracao.diasParaAgendar }, (_, indice) => somarDias(primeiro, indice))
  const de = new Date(instanteDeHoraLocal(primeiro, 0, fuso))
  const ate = new Date(instanteDeHoraLocal(somarDias(primeiro, configuracao.diasParaAgendar), 0, fuso))
  const contexto: ContextoDeHorarios = {
    barbeiros: selecionarBarbeiros(atendem, configuracao, pedido.barbeiroId),
    ocupacoes: await repositorios.agenda.listarOcupacoes(tenant, de, ate),
    regras: regrasDaConfiguracao(configuracao),
    fuso,
    agora: agora.getTime(),
    mostrarBarbeiros: configuracao.clienteEscolheBarbeiro,
  }
  return { dias: datas.map((data) => calcularDia(data, pedido.duracaoMin, contexto)) }
}
