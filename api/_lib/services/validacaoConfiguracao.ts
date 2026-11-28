import {
  ESTILOS_HORARIOS,
  GRADES_MINUTOS,
  LIMITES_CONFIGURACAO,
  MODOS_AGENDA,
  MODOS_CONFIRMACAO,
  NOTIFICACOES_EQUIPE,
  TIPOS_AVISO,
  type AparenciaDto,
  type ConfiguracaoPedidoDto,
} from '../../../shared/contracts.ts'
import { ehMarcaValida, MARCAS } from '../../../shared/marcas.ts'
import type { AvisoDoc } from '../models/documentos.ts'
import { lerFuncionamento } from './validacaoFuncionamento.ts'
import {
  campoInvalido,
  lerBooleano,
  lerDataOuNula,
  lerEnumerado,
  lerNumero,
  lerObjeto,
  lerTextoLivre,
  lerTextoNoFormato,
  type FaixaNumerica,
} from './leituraDeCampos.ts'

/** Pedido já validado: o aviso traz `Date`, como o documento guarda. */
export type ConfiguracaoValidada = Omit<ConfiguracaoPedidoDto, 'aviso'> & { aviso: AvisoDoc }

const inteiro = (minimo: number, maximo: number): FaixaNumerica => ({ minimo, maximo, inteiro: true })

/** Só dígitos com código do país (10 a 15), ou vazio quando a barbearia ainda não informou. */
const FORMATO_WHATSAPP = /^(\d{10,15})?$/

/** A cor da marca precisa ser uma das fixas (shared/marcas.ts). */
function lerMarca(valor: unknown): string {
  if (!ehMarcaValida(valor)) throw campoInvalido('aparencia.corPrincipal', valor, `uma das cores da marca: ${MARCAS.map((m) => m.cor).join(', ')}`)
  return valor
}

function lerAparencia(valor: unknown): AparenciaDto {
  const dados = lerObjeto(valor, 'aparencia')
  return {
    subtitulo: lerTextoLivre(dados.subtitulo, 'aparencia.subtitulo', LIMITES_CONFIGURACAO.subtitulo),
    corPrincipal: lerMarca(dados.corPrincipal),
  }
}

/** Aviso ligado precisa de mensagem; com início e fim, o fim vem depois do início. */
function lerAviso(valor: unknown): AvisoDoc {
  const dados = lerObjeto(valor, 'aviso')
  const aviso: AvisoDoc = {
    ativo: lerBooleano(dados.ativo, 'aviso.ativo'),
    mensagem: lerTextoLivre(dados.mensagem, 'aviso.mensagem', LIMITES_CONFIGURACAO.mensagemAviso),
    tipo: lerEnumerado(dados.tipo, 'aviso.tipo', TIPOS_AVISO),
    inicio: lerDataOuNula(dados.inicio, 'aviso.inicio'),
    fim: lerDataOuNula(dados.fim, 'aviso.fim'),
  }
  if (aviso.ativo && aviso.mensagem === '') throw campoInvalido('aviso.mensagem', aviso.mensagem, 'texto de 1 a 300 caracteres com o aviso ativo')
  if (aviso.inicio && aviso.fim && aviso.fim <= aviso.inicio) throw campoInvalido('aviso.fim', dados.fim, 'data depois do início do aviso')
  return aviso
}

/** Agenda: estilo, grade, intervalo e modo (docs/explore.md, 2.3). */
function lerAgenda(dados: Record<string, unknown>) {
  return {
    estiloHorarios: lerEnumerado(dados.estiloHorarios, 'estiloHorarios', ESTILOS_HORARIOS),
    grade: lerEnumerado(dados.grade, 'grade', GRADES_MINUTOS),
    intervaloAtendimentoMin: lerNumero(dados.intervaloAtendimentoMin, 'intervaloAtendimentoMin', inteiro(0, LIMITES_CONFIGURACAO.intervaloAtendimentoMaxMin)),
    modoAgenda: lerEnumerado(dados.modoAgenda, 'modoAgenda', MODOS_AGENDA),
    janelaSequencia: lerNumero(dados.janelaSequencia, 'janelaSequencia', inteiro(1, LIMITES_CONFIGURACAO.janelaSequenciaMaxHoras)),
    clienteEscolheBarbeiro: lerBooleano(dados.clienteEscolheBarbeiro, 'clienteEscolheBarbeiro'),
    exigeLoginParaAgendar: lerBooleano(dados.exigeLoginParaAgendar, 'exigeLoginParaAgendar'),
    diasParaAgendar: lerNumero(dados.diasParaAgendar, 'diasParaAgendar', inteiro(1, LIMITES_CONFIGURACAO.diasParaAgendarMax)),
  }
}

/** Confirmação e contato (docs/explore.md, 2.5 e 2.6). */
function lerConfirmacaoEContato(dados: Record<string, unknown>) {
  return {
    modoConfirmacao: lerEnumerado(dados.modoConfirmacao, 'modoConfirmacao', MODOS_CONFIRMACAO),
    limiteAgendamentosAtivos: lerNumero(dados.limiteAgendamentosAtivos, 'limiteAgendamentosAtivos', inteiro(1, LIMITES_CONFIGURACAO.limiteAgendamentosAtivosMax)),
    whatsappBarbearia: lerTextoNoFormato(dados.whatsappBarbearia, 'whatsappBarbearia', FORMATO_WHATSAPP, 'só dígitos com código do país (10 a 15), ou vazio'),
    enderecoBarbearia: lerTextoLivre(dados.enderecoBarbearia, 'enderecoBarbearia', LIMITES_CONFIGURACAO.endereco),
    prazoLiberacaoMin: lerNumero(dados.prazoLiberacaoMin, 'prazoLiberacaoMin', inteiro(0, LIMITES_CONFIGURACAO.prazoLiberacaoMaxMin)),
    notificacoes: lerEnumerado(dados.notificacoes, 'notificacoes', NOTIFICACOES_EQUIPE),
  }
}

/** Valida o corpo de PUT /painel/configuracao. O fuso horário não vem do pedido: ele é preservado. */
export function lerConfiguracaoPedido(corpo: unknown): ConfiguracaoValidada {
  const dados = lerObjeto(corpo, 'corpo')
  return { aparencia: lerAparencia(dados.aparencia), aviso: lerAviso(dados.aviso), funcionamento: lerFuncionamento(dados.funcionamento), ...lerAgenda(dados), ...lerConfirmacaoEContato(dados) }
}
