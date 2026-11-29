import type { EdicaoDeAgendamentoPedidoDto } from '../../../../shared/contracts.ts'
import { STATUS_QUE_OCUPAM_AGENDA } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { batemComOPlano, carregarCatalogos, planejar, type Planejado } from './criarAgendamentosDaEquipe.ts'
import { janelaDoDia, montarBlocos, type DependenciasDaReserva } from './criarAgendamento.ts'

function naoEditavel(codigo: string, motivo: string): ErroHttp {
  return new ErroHttp(409, 'AGENDAMENTO_NAO_EDITAVEL', `Agendamento ${codigo} não pode ser editado: ${motivo}.`)
}

/** Só edita o que ainda ocupa a agenda e tem uma pessoa (o que a equipe cria); atendimento seguido de várias pessoas se refaz. */
function exigirEditavel(agendamento: AgendamentoDoc | null, codigo: string): AgendamentoDoc {
  if (!agendamento) throw new ErroHttp(404, 'AGENDAMENTO_NAO_ENCONTRADO', `Agendamento ${JSON.stringify(codigo)} não encontrado (recebido: código fora desta barbearia).`)
  if (!STATUS_QUE_OCUPAM_AGENDA.includes(agendamento.status)) throw naoEditavel(codigo, `está ${agendamento.status}`)
  if (agendamento.blocos.length !== 1) throw naoEditavel(codigo, 'tem mais de uma pessoa')
  return agendamento
}

function documentoEditado(atual: AgendamentoDoc, plano: Planejado): AgendamentoDoc {
  return { ...atual, blocos: montarBlocos(plano.inicioMs, plano.reserva, plano.barbeiro._id), duracaoMin: plano.reserva.duracaoMin, preco: plano.reserva.preco }
}

/**
 * Edição pela equipe (admin e gerente): troca dia, horário, barbeiro e serviços de um agendamento que ainda ocupa a agenda.
 * Mesmas regras do "Agendar" da equipe: duração e preço vêm do catálogo e o barbeiro não pode ficar com dois agendamentos
 * ao mesmo tempo (o próprio agendamento não conta). Cliente, código, status e data de criação não mudam.
 */
export async function editarAgendamentoDaEquipe(membro: MembroEquipeDoc, codigo: string, pedido: EdicaoDeAgendamentoPedidoDto, dependencias: DependenciasDaReserva): Promise<void> {
  const { repositorios } = dependencias
  const atual = exigirEditavel(await repositorios.agenda.buscarPorCodigo(membro.tenant, codigo), codigo)
  const catalogos = await carregarCatalogos(membro.tenant, repositorios)
  const plano = planejar({ ...pedido, nome: atual.blocos[0]!.pessoa, telefone: '' }, 0, catalogos)
  const resultado = await repositorios.agenda.substituirSeLivre(membro.tenant, atual._id, janelaDoDia(plano.inicioMs, catalogos.fuso), (ocupacoes) => {
    const intervalos = ocupacoes.map((ocupacao) => ({ barbeiroId: ocupacao.barbeiroId, inicio: ocupacao.inicio.getTime(), fim: ocupacao.fim.getTime() }))
    return batemComOPlano(plano, intervalos) ? null : documentoEditado(atual, plano)
  })
  if (resultado === 'OCUPADO') throw new ErroHttp(409, 'HORARIO_INDISPONIVEL', `${plano.barbeiro.nome} já tem agendamento nesse horário (recebido: ${pedido.data} ${pedido.hora}). Escolha outro horário ou barbeiro.`)
}
