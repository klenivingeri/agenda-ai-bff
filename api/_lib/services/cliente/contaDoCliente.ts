import type { PerfilClienteDto } from '../../../../shared/contracts.ts'
import type { ClienteDoc } from '../../models/documentos.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { decifrar } from '../cifra.ts'
import type { ContaGoogle } from '../googleVerificador.ts'
import { ehContaGoogle } from './verificacao.ts'

/** Se a conta já tinha cadastro, ele manda; só a confirmação de contato pode vir do navegador (vale o que já foi confirmado). */
function unirCadastros(navegador: ClienteDoc | null, conta: ClienteDoc | null, email: string): ClienteDoc | null {
  if (!navegador) return conta
  if (!conta) return { ...navegador, clienteId: email }
  if (conta.contatoConfirmadoEm || !navegador.contatoConfirmadoEm) return conta
  return { ...conta, contatoConfirmadoEm: navegador.contatoConfirmadoEm, contatoConfirmadoPor: navegador.contatoConfirmadoPor }
}

/**
 * Primeiro login (ou login em outro aparelho): o ID do navegador **vira o e-mail**. O cadastro, a confirmação de contato e
 * os agendamentos do navegador passam para a conta (docs/explore.md, 2.6). Sem ID do navegador, não há o que migrar.
 * Exemplo: `await vincularNavegadorAConta(tenant, idDoNavegador, 'ana@x.com', repositorios)`.
 */
export async function vincularNavegadorAConta(tenant: string, idDoNavegador: string | null, email: string, repositorios: Repositorios): Promise<void> {
  if (!idDoNavegador || idDoNavegador === email) return
  const [navegador, conta] = await Promise.all([repositorios.clientes.buscarPorClienteId(tenant, idDoNavegador), repositorios.clientes.buscarPorClienteId(tenant, email)])
  const unido = unirCadastros(navegador, conta, email)
  if (unido) await repositorios.clientes.salvar(unido)
  if (navegador) await repositorios.clientes.remover(tenant, idDoNavegador)
  await repositorios.agenda.transferirDoCliente(tenant, idDoNavegador, email)
}

/** Perfil de quem está agendando. O telefone é decifrado só aqui, para o próprio dono. */
export async function montarPerfil(
  tenant: string,
  clienteId: string,
  conta: Pick<ContaGoogle, 'email' | 'nome'> | null,
  chaveDeDados: string | undefined,
  repositorios: Repositorios,
): Promise<PerfilClienteDto> {
  const cliente = await repositorios.clientes.buscarPorClienteId(tenant, clienteId)
  return {
    conta: conta ? { email: conta.email, nome: conta.nome } : null,
    nome: cliente?.nome ?? conta?.nome ?? null,
    telefone: cliente ? decifrar(cliente.telefoneCifrado, chaveDeDados) : null,
    // Selo só de quem tem e-mail no banco; vale mesmo antes do primeiro cadastro (nome e telefone), que a conta recém-criada ainda não tem.
    contatoConfirmado: ehContaGoogle(clienteId),
  }
}
