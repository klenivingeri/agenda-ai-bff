import type { AgendamentoDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { contatoDispensaConfirmacao } from '../cliente/verificacao.ts'
import { nomesDaEquipe, paraAgendamentoDto } from '../mapeadores.ts'
import { FORMATO_DO_CODIGO } from './codigoCurto.ts'

function naoEncontrado(codigo: string): ErroHttp {
  return new ErroHttp(404, 'AGENDAMENTO_NAO_ENCONTRADO', `Agendamento ${JSON.stringify(codigo)} não encontrado para este navegador.`)
}

/**
 * Status de um agendamento para o próprio cliente. Código inexistente e código de outro cliente dão a **mesma**
 * resposta 404, para ninguém descobrir pelo erro quais códigos existem. O segredo é o ID do navegador (docs/explore.md, 6.6).
 */
export async function consultarAgendamento(tenant: string, clienteId: string, codigo: string, repositorios: Repositorios): Promise<AgendamentoDto> {
  const codigoNormalizado = codigo.toUpperCase()
  if (!FORMATO_DO_CODIGO.test(codigoNormalizado)) throw naoEncontrado(codigo)
  const agendamento = await repositorios.agenda.buscarPorCodigo(tenant, codigoNormalizado)
  if (!agendamento || agendamento.clienteId !== clienteId) throw naoEncontrado(codigo)
  const [cliente, equipe] = await Promise.all([repositorios.clientes.buscarPorClienteId(tenant, clienteId), repositorios.equipe.listar(tenant)])
  return paraAgendamentoDto(agendamento, contatoDispensaConfirmacao(cliente), nomesDaEquipe(equipe))
}

/** Todos os agendamentos do navegador, do mais recente ao mais antigo. A tela separa Próximos e Histórico. */
export async function listarAgendamentosDoCliente(tenant: string, clienteId: string, repositorios: Repositorios): Promise<AgendamentoDto[]> {
  const [agendamentos, cliente, equipe] = await Promise.all([
    repositorios.agenda.listarDoCliente(tenant, clienteId),
    repositorios.clientes.buscarPorClienteId(tenant, clienteId),
    repositorios.equipe.listar(tenant),
  ])
  const nomes = nomesDaEquipe(equipe)
  return agendamentos.map((agendamento) => paraAgendamentoDto(agendamento, contatoDispensaConfirmacao(cliente), nomes))
}
