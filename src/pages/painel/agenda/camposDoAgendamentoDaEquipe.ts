import type { AgendamentoDaEquipePedidoDto, AgendamentosDaEquipePedidoDto, ItemDoPedidoDto, ServicoDto } from '../../../../shared/contracts.ts'
import { normalizarTelefone } from '@/lib/telefone.ts'

export interface CamposDaPessoa {
  /** Identidade da linha na tela (chave do React); não vai para o servidor. */
  chave: number
  nome: string
  /** Como se digita no Brasil, ou vazio quando a equipe ainda não tem o contato. */
  telefone: string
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

const HORA_PADRAO = '09:00'

/** Pessoa nova: repete o horário da anterior e passa para o barbeiro seguinte da lista, que é o caso do grupo atendido em paralelo. */
export function novaPessoa(chave: number, barbeiros: readonly { id: string }[], anterior?: CamposDaPessoa): CamposDaPessoa {
  const seguinte = anterior ? barbeiros.findIndex((barbeiro) => barbeiro.id === anterior.barbeiroId) + 1 : 0
  const barbeiro = barbeiros[seguinte % Math.max(barbeiros.length, 1)]
  return { chave, nome: '', telefone: '', hora: anterior?.hora ?? HORA_PADRAO, barbeiroId: barbeiro?.id ?? '', itens: [] }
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
  return { nome, telefone: lerTelefoneDigitado(pessoa.telefone, rotulo), data, hora: pessoa.hora, barbeiroId: pessoa.barbeiroId, itens: pessoa.itens }
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo (barbeiro livre, serviço ativo, duração). */
export function paraPedidoDaEquipe(campos: CamposDoAgendamentoDaEquipe): AgendamentosDaEquipePedidoDto {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(campos.data)) throw new Error(`Escolha o dia (recebido: ${JSON.stringify(campos.data)}).`)
  return { agendamentos: campos.pessoas.map((pessoa, indice) => lerPessoa(pessoa, indice, campos.data)) }
}
