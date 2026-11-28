import {
  GRADES_MINUTOS,
  LIMITES_CONFIGURACAO,
  type ConfiguracaoAdminDto,
  type ConfiguracaoPedidoDto,
  type EstiloHorarios,
  type GradeMinutos,
  type ModoAgenda,
  type ModoConfirmacao,
  type NotificacaoEquipe,
  type TipoAviso,
} from '../../../../shared/contracts.ts'
import { camposDoFuncionamento, paraFuncionamentoPedido, type CamposDoFuncionamento } from './camposDoFuncionamento.ts'

/** O que o formulário guarda: números e datas como texto dos campos, convertidos só ao salvar. */
export interface CamposDaConfiguracao {
  subtitulo: string
  corPrincipal: string
  avisoAtivo: boolean
  avisoMensagem: string
  avisoTipo: TipoAviso
  /** Valor de `<input type="datetime-local">` ("AAAA-MM-DDTHH:mm") ou vazio. */
  avisoInicio: string
  avisoFim: string
  estiloHorarios: EstiloHorarios
  grade: string
  intervaloAtendimentoMin: string
  modoAgenda: ModoAgenda
  janelaSequencia: string
  clienteEscolheBarbeiro: boolean
  exigeLoginParaAgendar: boolean
  diasParaAgendar: string
  modoConfirmacao: ModoConfirmacao
  limiteAgendamentosAtivos: string
  whatsappBarbearia: string
  enderecoBarbearia: string
  prazoLiberacaoMin: string
  notificacoes: NotificacaoEquipe
  funcionamento: CamposDoFuncionamento[]
}

const doisDigitos = (numero: number): string => String(numero).padStart(2, '0')

/** ISO -> valor do campo de data e hora, no fuso do navegador de quem edita. Vazio se não há data. */
export function isoParaCampoLocal(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  const dia = `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
  return `${dia}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
}

/** Inverso de `isoParaCampoLocal`: o texto do campo é hora local, então `new Date` já converte certo para UTC. */
export function campoLocalParaIso(valor: string, rotulo: string): string | null {
  if (valor === '') return null
  const data = new Date(valor)
  if (!Number.isNaN(data.getTime())) return data.toISOString()
  throw new Error(`${rotulo}: data inválida (recebido: ${JSON.stringify(valor)}). Escolha no seletor de data e hora.`)
}

/** Número inteiro digitado, dentro de uma faixa; a mensagem diz o recebido e o esperado. */
export function lerInteiroDigitado(texto: string, rotulo: string, minimo: number, maximo: number): number {
  const numero = Number(texto.trim())
  if (texto.trim() !== '' && Number.isInteger(numero) && numero >= minimo && numero <= maximo) return numero
  throw new Error(`${rotulo}: informe um número inteiro de ${minimo} a ${maximo} (recebido: ${JSON.stringify(texto)}).`)
}

/** WhatsApp só com dígitos: o admin pode colar "+55 (11) 99999-8888" que vira "5511999998888". */
export function soDigitos(texto: string): string {
  return texto.replace(/\D/g, '')
}

function camposDeAparenciaEAviso({ aparencia, aviso }: ConfiguracaoAdminDto) {
  return {
    subtitulo: aparencia.subtitulo,
    corPrincipal: aparencia.corPrincipal,
    avisoAtivo: aviso.ativo,
    avisoMensagem: aviso.mensagem,
    avisoTipo: aviso.tipo,
    avisoInicio: isoParaCampoLocal(aviso.inicio),
    avisoFim: isoParaCampoLocal(aviso.fim),
  }
}

function camposDeAgenda(configuracao: ConfiguracaoAdminDto) {
  return {
    estiloHorarios: configuracao.estiloHorarios,
    grade: String(configuracao.grade),
    intervaloAtendimentoMin: String(configuracao.intervaloAtendimentoMin),
    modoAgenda: configuracao.modoAgenda,
    janelaSequencia: String(configuracao.janelaSequencia),
    clienteEscolheBarbeiro: configuracao.clienteEscolheBarbeiro,
    exigeLoginParaAgendar: configuracao.exigeLoginParaAgendar,
    diasParaAgendar: String(configuracao.diasParaAgendar),
  }
}

function camposDeConfirmacao(configuracao: ConfiguracaoAdminDto) {
  return {
    modoConfirmacao: configuracao.modoConfirmacao,
    limiteAgendamentosAtivos: String(configuracao.limiteAgendamentosAtivos),
    whatsappBarbearia: configuracao.whatsappBarbearia,
    enderecoBarbearia: configuracao.enderecoBarbearia,
    prazoLiberacaoMin: String(configuracao.prazoLiberacaoMin),
    notificacoes: configuracao.notificacoes,
  }
}

export function camposDaConfiguracao(configuracao: ConfiguracaoAdminDto): CamposDaConfiguracao {
  return { ...camposDeAparenciaEAviso(configuracao), ...camposDeAgenda(configuracao), ...camposDeConfirmacao(configuracao), funcionamento: camposDoFuncionamento(configuracao.funcionamento) }
}

function lerAviso(campos: CamposDaConfiguracao): ConfiguracaoPedidoDto['aviso'] {
  const mensagem = campos.avisoMensagem.trim()
  if (campos.avisoAtivo && !mensagem) throw new Error('Aviso: escreva a mensagem ou desligue o aviso.')
  const inicio = campoLocalParaIso(campos.avisoInicio, 'Início do aviso')
  const fim = campoLocalParaIso(campos.avisoFim, 'Fim do aviso')
  if (inicio && fim && fim <= inicio) throw new Error('Aviso: o fim precisa ser depois do início.')
  return { ativo: campos.avisoAtivo, mensagem, tipo: campos.avisoTipo, inicio, fim }
}

function lerGrade(texto: string): GradeMinutos {
  const grade = GRADES_MINUTOS.find((opcao) => String(opcao) === texto)
  if (grade) return grade
  throw new Error(`Grade de horários: escolha uma das opções (recebido: ${JSON.stringify(texto)}).`)
}

function lerWhatsapp(texto: string): string {
  const digitos = soDigitos(texto)
  if (/^(\d{10,15})?$/.test(digitos)) return digitos
  throw new Error(`WhatsApp: informe o número com DDD e código do país, de 10 a 15 dígitos (recebido: ${JSON.stringify(texto)}). Exemplo: 5511999998888.`)
}

function lerEndereco(texto: string): string {
  const endereco = texto.trim()
  if (endereco.length <= LIMITES_CONFIGURACAO.endereco) return endereco
  throw new Error(`Endereço: use até ${LIMITES_CONFIGURACAO.endereco} caracteres (recebido: ${endereco.length}).`)
}

function lerContatoDaBarbearia(campos: CamposDaConfiguracao) {
  return { whatsappBarbearia: lerWhatsapp(campos.whatsappBarbearia), enderecoBarbearia: lerEndereco(campos.enderecoBarbearia) }
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo. */
export function paraConfiguracaoPedido(campos: CamposDaConfiguracao): ConfiguracaoPedidoDto {
  return {
    aparencia: { subtitulo: campos.subtitulo.trim(), corPrincipal: campos.corPrincipal },
    aviso: lerAviso(campos),
    estiloHorarios: campos.estiloHorarios,
    grade: lerGrade(campos.grade),
    intervaloAtendimentoMin: lerInteiroDigitado(campos.intervaloAtendimentoMin, 'Intervalo entre atendimentos', 0, LIMITES_CONFIGURACAO.intervaloAtendimentoMaxMin),
    modoAgenda: campos.modoAgenda,
    janelaSequencia: lerInteiroDigitado(campos.janelaSequencia, 'Janela do modo Sequência', 1, LIMITES_CONFIGURACAO.janelaSequenciaMaxHoras),
    clienteEscolheBarbeiro: campos.clienteEscolheBarbeiro,
    exigeLoginParaAgendar: campos.exigeLoginParaAgendar,
    diasParaAgendar: lerInteiroDigitado(campos.diasParaAgendar, 'Dias para agendar', 1, LIMITES_CONFIGURACAO.diasParaAgendarMax),
    modoConfirmacao: campos.modoConfirmacao,
    limiteAgendamentosAtivos: lerInteiroDigitado(campos.limiteAgendamentosAtivos, 'Limite de agendamentos ativos', 1, LIMITES_CONFIGURACAO.limiteAgendamentosAtivosMax),
    ...lerContatoDaBarbearia(campos),
    prazoLiberacaoMin: lerInteiroDigitado(campos.prazoLiberacaoMin, 'Prazo de liberação', 0, LIMITES_CONFIGURACAO.prazoLiberacaoMaxMin),
    notificacoes: campos.notificacoes,
    funcionamento: paraFuncionamentoPedido(campos.funcionamento),
  }
}
