import { ObjectId } from '../../models/objectId.ts'
import type { BloqueioPedidoDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { AgendamentoDoc, MembroEquipeDoc } from '../../models/documentos.ts'
import { instanteDeHoraLocal } from '../disponibilidade/tempoLocal.ts'
import { carregarCatalogos } from './criarAgendamentosDaEquipe.ts'
import { janelaDoDia, type DependenciasDaReserva } from './criarAgendamento.ts'

const MS_POR_MINUTO = 60_000
const DURACAO_DO_BLOQUEIO_MIN = 60
const MAXIMO_DE_TENTATIVAS_DO_CODIGO = 5

/** O barbeiro só bloqueia a própria agenda; admin e gerente bloqueiam a de qualquer barbeiro que atende. */
function barbeiroDoBloqueio(membro: MembroEquipeDoc, pedido: BloqueioPedidoDto): string {
  const id = pedido.barbeiroId ?? membro._id.toHexString()
  if (membro.papel === 'BARBER' && id !== membro._id.toHexString()) {
    throw new ErroHttp(403, 'SEM_PERMISSAO', `O barbeiro só bloqueia a própria agenda (recebido: barbeiro ${JSON.stringify(id)}).`)
  }
  return id
}

function horarioOcupado(pedido: BloqueioPedidoDto): ErroHttp {
  return new ErroHttp(409, 'HORARIO_INDISPONIVEL', `Não dá para bloquear ${pedido.data} ${pedido.hora}: o barbeiro já tem agendamento ou bloqueio nesse horário.`)
}

function documentoDoBloqueio(membro: MembroEquipeDoc, barbeiroId: string, inicioMs: number, codigo: string, agora: Date): AgendamentoDoc {
  const inicio = new Date(inicioMs)
  const fim = new Date(inicioMs + DURACAO_DO_BLOQUEIO_MIN * MS_POR_MINUTO)
  return {
    _id: new ObjectId(),
    tenant: membro.tenant,
    codigo,
    clienteId: `bloqueio-${codigo}`,
    status: 'CONFIRMED',
    blocos: [{ pessoa: 'Bloqueio', barbeiroId: new ObjectId(barbeiroId), inicio, fim, servicos: [] }],
    duracaoMin: DURACAO_DO_BLOQUEIO_MIN,
    preco: 0,
    criadoEm: agora,
    bloqueio: true,
  }
}

/**
 * Bloqueia a hora cheia de um barbeiro (emergência): vira um agendamento confirmado sem cliente nem serviço, com `bloqueio`,
 * para ocupar a agenda (o site deixa de oferecer o horário) sem entrar nas estatísticas. Não passa por cima de agendamento existente.
 */
export async function bloquearHorario(membro: MembroEquipeDoc, pedido: BloqueioPedidoDto, dependencias: DependenciasDaReserva): Promise<{ codigo: string }> {
  const { repositorios, agora, sortearCodigo } = dependencias
  const barbeiroId = barbeiroDoBloqueio(membro, pedido)
  const { barbeiros, fuso } = await carregarCatalogos(membro.tenant, repositorios)
  if (!barbeiros.has(barbeiroId)) throw new ErroHttp(404, 'BARBEIRO_NAO_ENCONTRADO', `Barbeiro ${JSON.stringify(barbeiroId)} não atende nesta barbearia (recebido: id fora dos barbeiros ativos que atendem).`)
  const [hora = 0] = pedido.hora.split(':').map(Number)
  const inicioMs = instanteDeHoraLocal(pedido.data, hora * 60, fuso)
  const fimMs = inicioMs + DURACAO_DO_BLOQUEIO_MIN * MS_POR_MINUTO
  for (let tentativa = 0; tentativa < MAXIMO_DE_TENTATIVAS_DO_CODIGO; tentativa += 1) {
    const documento = documentoDoBloqueio(membro, barbeiroId, inicioMs, sortearCodigo(), agora)
    const resultado = await repositorios.agenda.criarSeLivre(membro.tenant, janelaDoDia(inicioMs, fuso), (ocupacoes) => {
      const bate = ocupacoes.some((ocupacao) => ocupacao.barbeiroId === barbeiroId && ocupacao.inicio.getTime() < fimMs && ocupacao.fim.getTime() > inicioMs)
      return bate ? null : documento
    })
    if (resultado === 'OCUPADO') throw horarioOcupado(pedido)
    if (resultado === 'CRIADO') return { codigo: documento.codigo }
  }
  throw new ErroHttp(503, 'CODIGO_INDISPONIVEL', `Não foi possível gerar um código de bloqueio depois de ${MAXIMO_DE_TENTATIVAS_DO_CODIGO} tentativas. Tente de novo.`)
}

/** Desfaz um bloqueio. Só bloqueio: o código de um atendimento de cliente responde 404, e o barbeiro só desfaz os da própria agenda. */
export async function desbloquearHorario(membro: MembroEquipeDoc, codigo: string, { repositorios }: DependenciasDaReserva): Promise<void> {
  const bloqueio = await repositorios.agenda.buscarPorCodigo(membro.tenant, codigo)
  if (!bloqueio?.bloqueio) throw new ErroHttp(404, 'BLOQUEIO_NAO_ENCONTRADO', `Bloqueio ${JSON.stringify(codigo)} não encontrado (recebido: código fora desta barbearia ou de um atendimento).`)
  if (membro.papel === 'BARBER' && !bloqueio.blocos.some((bloco) => bloco.barbeiroId?.equals(membro._id))) {
    throw new ErroHttp(403, 'SEM_PERMISSAO', 'O barbeiro só desfaz bloqueios da própria agenda.')
  }
  await repositorios.agenda.removerBloqueio(membro.tenant, bloqueio._id)
}
