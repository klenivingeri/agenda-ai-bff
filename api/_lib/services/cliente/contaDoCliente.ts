import { randomUUID } from 'node:crypto'
import type { PerfilClienteDto } from '../../../../shared/contracts.ts'
import type { ClienteDoc } from '../../models/documentos.ts'
import { ObjectId } from '../../models/objectId.ts'
import type { Repositorios } from '../../repositories/contratos.ts'
import { cifrar, decifrar } from '../cifra.ts'
import type { ContaGoogle } from '../googleVerificador.ts'
import { clienteVerificado } from './verificacao.ts'

/** Cadastro que já tem WhatsApp: o telefone é obrigatório no agendamento, então "vazio" é só a conta recém-criada. */
const temTelefone = (cliente: ClienteDoc, chave: string | undefined): boolean => decifrar(cliente.telefoneCifrado, chave) !== ''

/** O cadastro da conta manda, se já tem telefone; senão vale o do navegador. */
function escolherBase(existente: ClienteDoc | null, navegador: ClienteDoc | null, chave: string | undefined): ClienteDoc | null {
  if (existente && (!navegador || temTelefone(existente, chave))) return existente
  return navegador ?? existente
}

/** Recifra o e-mail só se mudou (a conta Google pode trocar de e-mail): cada cifra tem IV novo. */
function emailCifradoDaConta(existente: ClienteDoc | null, email: string, chave: string | undefined): string {
  if (existente?.emailCifrado && decifrar(existente.emailCifrado, chave) === email) return existente.emailCifrado
  return cifrar(email, chave)
}

function montarCadastroDaConta(tenant: string, conta: ContaGoogle, existente: ClienteDoc | null, navegador: ClienteDoc | null, chave: string | undefined, agora: Date): ClienteDoc {
  const base = escolherBase(existente, navegador, chave)
  return {
    _id: existente?._id ?? new ObjectId(),
    tenant,
    // O ID da conta não é UUID puro de propósito: o cabeçalho `x-cliente-id` só aceita UUID, então ninguém assume a conta por ele.
    clienteId: existente?.clienteId ?? `conta-${randomUUID()}`,
    nome: base?.nome ?? conta.nome,
    telefoneCifrado: base?.telefoneCifrado ?? cifrar('', chave),
    ...(base?.telefoneHash ? { telefoneHash: base.telefoneHash } : {}),
    emailCifrado: emailCifradoDaConta(existente, conta.email, chave),
    googleSub: conta.sub,
    criadoEm: base?.criadoEm ?? agora,
  }
}

/**
 * Login Google: acha a conta pelo `sub` (ou cria uma, com ID próprio `conta-<uuid>`) e traz para ela o cadastro e os
 * agendamentos do navegador (docs/explore.md, 2.6). Sem ID do navegador, não há o que migrar. Devolve o `clienteId` da conta.
 * Exemplo: `const clienteId = await entrarNaConta(tenant, idDoNavegador, conta, chave, repositorios)`.
 */
export async function entrarNaConta(tenant: string, idDoNavegador: string | null, conta: ContaGoogle, chave: string | undefined, repositorios: Repositorios, agora = new Date()): Promise<string> {
  const [existente, navegador] = await Promise.all([
    repositorios.clientes.buscarPorGoogleSub(tenant, conta.sub),
    idDoNavegador ? repositorios.clientes.buscarPorClienteId(tenant, idDoNavegador) : null,
  ])
  const cadastro = montarCadastroDaConta(tenant, conta, existente, navegador, chave, agora)
  await repositorios.clientes.salvar(cadastro)
  if (idDoNavegador) {
    if (navegador) await repositorios.clientes.remover(tenant, idDoNavegador)
    await repositorios.agenda.transferirDoCliente(tenant, idDoNavegador, cadastro.clienteId)
  }
  return cadastro.clienteId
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
    verificado: clienteVerificado(cliente),
  }
}
