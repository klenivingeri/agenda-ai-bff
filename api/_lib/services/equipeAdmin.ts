import { ObjectId } from '../models/objectId.ts'
import type { FuncionamentoDiaDto, MembroPedidoDto, NovoMembroPedidoDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import type { RepositorioEquipe } from '../repositories/contratos.ts'
import { exigirDentroDoFuncionamento } from './funcionamento.ts'
import { gerarHashDeSenha } from './senha.ts'

function membroNaoEncontrado(id: string): ErroHttp {
  return new ErroHttp(404, 'NAO_ENCONTRADO', `Membro da equipe não encontrado (recebido: ${JSON.stringify(id)}). Esperado: id de um membro desta barbearia.`)
}

async function buscarMembro(equipe: RepositorioEquipe, tenant: string, id: string): Promise<MembroEquipeDoc> {
  const membro = await equipe.buscarPorId(tenant, id)
  if (membro) return membro
  throw membroNaoEncontrado(id)
}

/** O admin não se rebaixa nem se desativa: sem isso a barbearia podia ficar sem ninguém que configure. */
function conferirAutoAlteracao(atual: MembroEquipeDoc, quemEdita: MembroEquipeDoc, pedido: MembroPedidoDto): void {
  if (!atual._id.equals(quemEdita._id)) return
  if (pedido.papel === atual.papel && pedido.ativo === atual.ativo) return
  throw new ErroHttp(409, 'AUTO_ALTERACAO', 'Você não pode mudar o próprio papel nem se desativar. Peça a outro admin.')
}

const dadosEditaveis = (pedido: MembroPedidoDto) => ({
  nome: pedido.nome,
  papel: pedido.papel,
  ativo: pedido.ativo,
  atende: pedido.atende,
  horarios: pedido.horarios,
  folgas: pedido.folgas,
  permissoes: pedido.permissoes,
})

export async function criarMembro(equipe: RepositorioEquipe, tenant: string, pedido: NovoMembroPedidoDto, funcionamento: readonly FuncionamentoDiaDto[]): Promise<MembroEquipeDoc> {
  exigirDentroDoFuncionamento(pedido.horarios, funcionamento)
  if (await equipe.buscarPorEmail(tenant, pedido.email)) {
    throw new ErroHttp(409, 'EMAIL_EM_USO', `Já existe alguém da equipe com o e-mail ${JSON.stringify(pedido.email)}. Use outro e-mail.`)
  }
  const membro: MembroEquipeDoc = { _id: new ObjectId(), tenant, email: pedido.email, senhaHash: await gerarHashDeSenha(pedido.senha), criadoEm: new Date(), ...dadosEditaveis(pedido) }
  await equipe.criar(membro)
  return membro
}

export async function atualizarMembro(equipe: RepositorioEquipe, quemEdita: MembroEquipeDoc, id: string, pedido: MembroPedidoDto, funcionamento: readonly FuncionamentoDiaDto[]): Promise<MembroEquipeDoc> {
  exigirDentroDoFuncionamento(pedido.horarios, funcionamento)
  const atual = await buscarMembro(equipe, quemEdita.tenant, id)
  conferirAutoAlteracao(atual, quemEdita, pedido)
  const novo: MembroEquipeDoc = { ...atual, ...dadosEditaveis(pedido) }
  await equipe.salvar(novo)
  return novo
}

/** O admin define a senha nova; quem a recebe troca depois pelo Perfil. */
export async function redefinirSenha(equipe: RepositorioEquipe, tenant: string, id: string, novaSenha: string): Promise<void> {
  const membro = await buscarMembro(equipe, tenant, id)
  await equipe.atualizarSenha(tenant, membro._id.toHexString(), await gerarHashDeSenha(novaSenha))
}
