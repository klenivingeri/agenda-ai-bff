import type { AgendamentoDaEquipePedidoDto, AgendamentoPainelDto, AgendamentosDaEquipePedidoDto, BlocoDoAgendamentoDto, CategoriaDto, EdicaoDeAgendamentoPedidoDto, ItemDoPedidoDto, ServicoDto, ServicoReservadoDto } from '../../../../shared/contracts.ts'
import { diaNoFuso, horaNoFuso } from '@/lib/dias.ts'
import { normalizarTelefone } from '@/lib/telefone.ts'

export interface CamposDaPessoa {
  /** Identidade da linha na tela (chave do React); não vai para o servidor. */
  chave: number
  nome: string
  /** Como se digita no Brasil, ou vazio quando a equipe ainda não tem o contato. */
  telefone: string
  /** Cliente escolhido na lista de sugestões; some quando nome ou telefone são editados à mão. */
  clienteId?: string
  /** "HH:mm" no relógio da barbearia. */
  hora: string
  barbeiroId: string
  itens: ItemDoPedidoDto[]
}

export interface CamposDoAgendamentoDaEquipe {
  /** "AAAA-MM-DD" no fuso da barbearia. */
  data: string
  pessoas: CamposDaPessoa[]
}

/** Pessoa nova: começa sem horário (o select pede para escolher), repete o da anterior e passa para o barbeiro seguinte da lista, que é o caso do grupo atendido em paralelo. */
export function novaPessoa(chave: number, barbeiros: readonly { id: string }[], anterior?: CamposDaPessoa): CamposDaPessoa {
  const seguinte = anterior ? barbeiros.findIndex((barbeiro) => barbeiro.id === anterior.barbeiroId) + 1 : 0
  const barbeiro = barbeiros[seguinte % Math.max(barbeiros.length, 1)]
  return { chave, nome: '', telefone: '', hora: anterior?.hora ?? '', barbeiroId: barbeiro?.id ?? '', itens: [] }
}

/** Serviço recém-escolhido: cada pergunta já vem com a primeira opção, e a equipe troca se precisar. */
export function itemDoServico(servico: ServicoDto): ItemDoPedidoDto {
  return { servicoId: servico.id, respostas: Object.fromEntries(servico.perguntas.map((pergunta) => [pergunta.id, 0])) }
}

function lerTelefoneDigitado(telefone: string, rotulo: string): string {
  if (telefone.trim() === '') return ''
  const digitos = normalizarTelefone(telefone)
  if (digitos) return digitos
  throw new Error(`${rotulo}: telefone inválido (recebido: ${JSON.stringify(telefone)}). Use DDD e número, como (11) 99999-8888, ou deixe em branco.`)
}

function lerPessoa(pessoa: CamposDaPessoa, indice: number, data: string): AgendamentoDaEquipePedidoDto {
  const rotulo = `Pessoa ${indice + 1}`
  const nome = pessoa.nome.trim()
  if (!nome) throw new Error(`${rotulo}: informe o nome.`)
  if (!pessoa.barbeiroId) throw new Error(`${rotulo}: escolha o barbeiro.`)
  if (!/^\d{2}:\d{2}$/.test(pessoa.hora)) throw new Error(`${rotulo}: escolha o horário (recebido: ${JSON.stringify(pessoa.hora)}).`)
  if (pessoa.itens.length === 0) throw new Error(`${rotulo}: escolha ao menos um serviço.`)
  return { nome, telefone: lerTelefoneDigitado(pessoa.telefone, rotulo), ...(pessoa.clienteId ? { clienteId: pessoa.clienteId } : {}), data, hora: pessoa.hora, barbeiroId: pessoa.barbeiroId, itens: pessoa.itens }
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo (barbeiro livre, serviço ativo, duração). */
export function paraPedidoDaEquipe(campos: CamposDoAgendamentoDaEquipe): AgendamentosDaEquipePedidoDto {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(campos.data)) throw new Error(`Escolha o dia (recebido: ${JSON.stringify(campos.data)}).`)
  return { agendamentos: campos.pessoas.map((pessoa, indice) => lerPessoa(pessoa, indice, campos.data)) }
}

/** Respostas do snapshot (texto) de volta para a posição da opção no catálogo atual; o que não existe mais cai na primeira opção. */
function respostasDoItem(servico: ServicoDto, reservado: ServicoReservadoDto): Record<string, number> {
  return Object.fromEntries(
    servico.perguntas.map((pergunta) => {
      const escolhida = reservado.respostas.find((resposta) => resposta.pergunta === pergunta.enunciado)
      return [pergunta.id, Math.max(0, pergunta.opcoes.findIndex((opcao) => opcao.rotulo === escolhida?.opcao))]
    }),
  )
}

/** Serviços do agendamento que ainda existem no catálogo ativo; um serviço desativado depois não volta para o formulário. */
function itensDoBloco(bloco: BlocoDoAgendamentoDto, categorias: readonly CategoriaDto[]): ItemDoPedidoDto[] {
  const catalogo = new Map(categorias.flatMap((categoria) => categoria.servicos).map((servico) => [servico.id, servico]))
  return bloco.servicos.flatMap((reservado) => {
    const servico = catalogo.get(reservado.servicoId)
    return servico ? [{ servicoId: servico.id, respostas: respostasDoItem(servico, reservado) }] : []
  })
}

/** Formulário de edição já preenchido com o dia, o horário, o barbeiro e os serviços do agendamento (um bloco: uma pessoa). */
export function camposDaEdicao(agendamento: AgendamentoPainelDto, categorias: readonly CategoriaDto[], fuso: string): CamposDoAgendamentoDaEquipe {
  const bloco = agendamento.blocos[0]!
  const pessoa: CamposDaPessoa = { chave: 0, nome: bloco.pessoa, telefone: '', hora: horaNoFuso(bloco.inicio, fuso), barbeiroId: bloco.barbeiroId ?? '', itens: itensDoBloco(bloco, categorias) }
  return { data: diaNoFuso(bloco.inicio, fuso), pessoas: [pessoa] }
}

/** Pedido de `PUT /painel/agendamentos/:codigo`: a primeira (e única) pessoa, sem nome e telefone, que são do cliente. */
export function paraPedidoDeEdicao(campos: CamposDoAgendamentoDaEquipe): EdicaoDeAgendamentoPedidoDto {
  const { data, hora, barbeiroId, itens } = paraPedidoDaEquipe(campos).agendamentos[0]!
  return { data, hora, barbeiroId, itens }
}
