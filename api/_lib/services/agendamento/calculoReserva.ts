import { LIMITES_HORARIOS, type PessoaDoPedidoDto } from '../../../../shared/contracts.ts'
import { ErroHttp } from '../../http/ErroHttp.ts'
import type { RespostaReservadaDoc, ServicoDoc, ServicoReservadoDoc } from '../../models/documentos.ts'

/** Serviços como ficaram na reserva de uma pessoa, com a duração dela. */
export interface PessoaCalculada {
  pessoa: string
  servicos: ServicoReservadoDoc[]
  duracaoMin: number
}

export interface ReservaCalculada {
  pessoas: PessoaCalculada[]
  duracaoMin: number
  preco: number
}

const emCentavos = (valor: number): number => Math.round(valor * 100) / 100

function respostaInvalida(servico: ServicoDoc, pergunta: string, recebido: unknown, opcoes: number): ErroHttp {
  const esperado = `posição de 0 a ${opcoes - 1}`
  return new ErroHttp(400, 'RESPOSTA_INVALIDA', `Resposta da pergunta ${JSON.stringify(pergunta)} do serviço ${JSON.stringify(servico.nome)} inválida (recebido: ${String(recebido)}). Esperado: ${esperado}.`)
}

function exigirRespostasConhecidas(servico: ServicoDoc, respostas: Record<string, number>): void {
  const conhecidas = new Set(servico.perguntas.map((pergunta) => pergunta.id))
  const desconhecida = Object.keys(respostas).find((id) => !conhecidas.has(id))
  if (desconhecida === undefined) return
  throw new ErroHttp(400, 'RESPOSTA_INVALIDA', `Pergunta ${JSON.stringify(desconhecida)} não existe no serviço ${JSON.stringify(servico.nome)}. Esperado: ${JSON.stringify([...conhecidas])}.`)
}

/** Duração e preço do serviço com as respostas, mais o texto das respostas para o snapshot. Toda pergunta precisa de resposta válida. */
function reservarServico(servico: ServicoDoc, respostas: Record<string, number>): ServicoReservadoDoc {
  exigirRespostasConhecidas(servico, respostas)
  let duracaoMin = servico.duracaoBaseMin
  let preco = servico.preco
  const textos: RespostaReservadaDoc[] = []
  for (const pergunta of servico.perguntas) {
    const indice = respostas[pergunta.id]
    const opcao = indice === undefined ? undefined : pergunta.opcoes[indice]
    if (!opcao) throw respostaInvalida(servico, pergunta.id, indice, pergunta.opcoes.length)
    duracaoMin += opcao.ajusteDuracaoMin
    preco += opcao.ajustePreco
    textos.push({ pergunta: pergunta.enunciado, opcao: opcao.rotulo })
  }
  return { servicoId: servico._id, nome: servico.nome, preco: emCentavos(preco), duracaoMin, respostas: textos }
}

function servicoAtivo(servicos: ReadonlyMap<string, ServicoDoc>, id: string): ServicoDoc {
  const servico = servicos.get(id)
  if (servico) return servico
  throw new ErroHttp(409, 'SERVICO_INDISPONIVEL', `Serviço ${JSON.stringify(id)} não está disponível (recebido: id fora do catálogo ativo). Escolha de novo na Home.`)
}

function calcularPessoa(pessoa: PessoaDoPedidoDto, servicos: ReadonlyMap<string, ServicoDoc>): PessoaCalculada {
  const reservados = pessoa.itens.map((item) => reservarServico(servicoAtivo(servicos, item.servicoId), item.respostas))
  return { pessoa: pessoa.nome, servicos: reservados, duracaoMin: reservados.reduce((soma, servico) => soma + servico.duracaoMin, 0) }
}

/**
 * Recalcula duração e preço **no servidor**, a partir do catálogo ativo: o que o navegador mandou só diz *quais*
 * serviços e respostas. Assim ninguém reserva 15 minutos para um serviço de 60 (docs/explore.md, 2.2).
 */
export function calcularReserva(pessoas: readonly PessoaDoPedidoDto[], servicos: ReadonlyMap<string, ServicoDoc>): ReservaCalculada {
  const calculadas = pessoas.map((pessoa) => calcularPessoa(pessoa, servicos))
  const duracaoMin = calculadas.reduce((soma, pessoa) => soma + pessoa.duracaoMin, 0)
  if (duracaoMin > LIMITES_HORARIOS.duracaoMaximaMin) {
    throw new ErroHttp(400, 'DURACAO_EXCEDIDA', `Duração total de ${duracaoMin} min (recebido). Esperado: no máximo ${LIMITES_HORARIOS.duracaoMaximaMin} min por agendamento.`)
  }
  const preco = emCentavos(calculadas.flatMap((pessoa) => pessoa.servicos).reduce((soma, servico) => soma + servico.preco, 0))
  return { pessoas: calculadas, duracaoMin, preco }
}
