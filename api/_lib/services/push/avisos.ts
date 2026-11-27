import type { AgendamentoDoc, InscricaoPushDoc } from '../../models/documentos.ts'
import { deveAvisarEquipe, recebeAvisos } from '../agendamento/pendencias.ts'
import { enviarAviso, type DependenciasDePush } from './envio.ts'

/** O agendamento que o cliente acabou de criar, como a rota o conhece. */
export interface NovoAgendamento {
  tenant: string
  nomeDoCliente: string
  /** ISO do início do primeiro atendimento. */
  inicio: string
  contatoConfirmado: boolean
}

/** "27/11, 14:30" no fuso da barbearia (o do aparelho de quem recebe pode ser outro). */
function quando(inicio: Date | string, fuso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(inicio))
}

/** Aparelhos da equipe que recebem avisos: membros ativos com a permissão (admin e gerente sempre; barbeiro só com `recebeAvisos`). */
async function aparelhosDaEquipe(tenant: string, { repositorios }: DependenciasDePush): Promise<InscricaoPushDoc[]> {
  const membros = (await repositorios.equipe.listar(tenant)).filter((membro) => membro.ativo && recebeAvisos(membro))
  const porMembro = await Promise.all(membros.map((membro) => repositorios.inscricoesPush.listarDoDono(tenant, 'EQUIPE', membro._id.toHexString())))
  return porMembro.flat()
}

/** Avisa a equipe de um agendamento novo, se a configuração "Avisos de agendamento para a equipe" manda. */
export async function avisarEquipeDoNovoAgendamento(novo: NovoAgendamento, dependencias: DependenciasDePush): Promise<void> {
  const configuracao = await dependencias.repositorios.configuracoes.buscar(novo.tenant)
  if (!configuracao || !deveAvisarEquipe(configuracao.notificacoes, novo.contatoConfirmado)) return
  const aviso = { titulo: 'Novo agendamento', corpo: `${novo.nomeDoCliente} · ${quando(novo.inicio, configuracao.fusoHorario)}`, url: '/painel' }
  await enviarAviso(novo.tenant, await aparelhosDaEquipe(novo.tenant, dependencias), aviso, dependencias)
}

/** Avisa os aparelhos do cliente (o ID do navegador dele) de que a barbearia confirmou o horário. */
export async function avisarClienteDaConfirmacao(agendamento: AgendamentoDoc, dependencias: DependenciasDePush): Promise<void> {
  const { tenant, clienteId, codigo, blocos } = agendamento
  const configuracao = await dependencias.repositorios.configuracoes.buscar(tenant)
  const inicio = blocos[0]?.inicio
  if (!configuracao || !inicio) return
  const aviso = { titulo: 'Horário confirmado', corpo: `Seu horário de ${quando(inicio, configuracao.fusoHorario)} foi confirmado.`, url: `/agendamento/${codigo}` }
  await enviarAviso(tenant, await dependencias.repositorios.inscricoesPush.listarDoDono(tenant, 'CLIENTE', clienteId), aviso, dependencias)
}
