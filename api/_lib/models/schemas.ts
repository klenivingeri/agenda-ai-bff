import {
  ESTILOS_HORARIOS,
  GRADES_MINUTOS,
  MODOS_AGENDA,
  MODOS_CONFIRMACAO,
  NOTIFICACOES_EQUIPE,
  PAPEIS,
  STATUS_AGENDAMENTO,
  TIPOS_AVISO,
} from '../../../shared/contracts.ts'
import { MAXIMO_DE_FUNCIONARIOS } from '../../../shared/assinatura.ts'

/** Esquemas de validação do Mongo ($jsonSchema). Rejeitam, no banco, documento que fuja do contrato. */

type EsquemaBson = Record<string, unknown>

const texto: EsquemaBson = { bsonType: 'string' }
const textoNaoVazio: EsquemaBson = { bsonType: 'string', minLength: 1 }
const booleano: EsquemaBson = { bsonType: 'bool' }
const data: EsquemaBson = { bsonType: 'date' }
const inteiroNaoNegativo: EsquemaBson = { bsonType: 'int', minimum: 0 }
const numeroNaoNegativo: EsquemaBson = { bsonType: ['int', 'long', 'double', 'decimal'], minimum: 0 }
const idDoMongo: EsquemaBson = { bsonType: 'objectId' }
const dataOuNulo: EsquemaBson = { bsonType: ['date', 'null'] }
const textoOuNulo: EsquemaBson = { bsonType: ['string', 'null'] }
const horaDoDia: EsquemaBson = { bsonType: 'string', pattern: '^([01][0-9]|2[0-3]):[0-5][0-9]$' }

function objeto(propriedades: Record<string, EsquemaBson>): EsquemaBson {
  return { bsonType: 'object', required: Object.keys(propriedades), additionalProperties: false, properties: propriedades }
}

function lista(itens: EsquemaBson): EsquemaBson {
  return { bsonType: 'array', items: itens }
}

const enumerado = (valores: readonly (string | number)[]): EsquemaBson => ({ enum: [...valores] })

const intervaloDoDia = (): EsquemaBson => objeto({ inicio: horaDoDia, fim: horaDoDia })

const horarioSemanal = (): EsquemaBson =>
  objeto({
    diaSemana: { bsonType: 'int', minimum: 0, maximum: 6 },
    expediente: { anyOf: [{ bsonType: 'null' }, intervaloDoDia()] },
    almoco: { anyOf: [{ bsonType: 'null' }, intervaloDoDia()] },
  })

/** `dominios`, `googleClientId` e as chaves VAPID são opcionais: os registros anteriores ao host por tenant não os têm. */
const camposObrigatoriosDaBarbearia = { _id: idDoMongo, tenant: textoNaoVazio, nome: textoNaoVazio, ativa: booleano, criadoEm: data }
/** Assinatura gravada pelo painel do dono (agenda-ai-painel). `valores` são centavos próprios da barbearia; cada campo é opcional (ausente = vale o padrão). */
const centavos: EsquemaBson = { bsonType: ['int', 'long', 'double'], minimum: 0 }
const assinatura: EsquemaBson = {
  bsonType: 'object',
  required: ['periodo', 'inicio', 'validaAte'],
  additionalProperties: false,
  properties: {
    periodo: textoNaoVazio,
    inicio: data,
    validaAte: data,
    valores: { bsonType: 'object', additionalProperties: false, properties: { adminCentavos: centavos, funcionarioCentavos: centavos } },
    funcionariosPermitidos: { bsonType: 'int', minimum: 0, maximum: MAXIMO_DE_FUNCIONARIOS },
  },
}
const solicitacaoDePlano: EsquemaBson = {
  bsonType: 'object',
  required: ['funcionarios', 'em'],
  additionalProperties: false,
  properties: { funcionarios: { bsonType: 'int', minimum: 0, maximum: MAXIMO_DE_FUNCIONARIOS }, em: data },
}
const barbearias: EsquemaBson = {
  ...objeto(camposObrigatoriosDaBarbearia),
  properties: { ...camposObrigatoriosDaBarbearia, dominios: lista(textoNaoVazio), googleClientId: texto, vapidPublicKey: texto, vapidPrivadaCifrada: texto, assinatura, solicitacaoDePlano },
}

const configuracoes = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  aparencia: objeto({ subtitulo: texto, corPrincipal: { bsonType: 'string', pattern: '^#[0-9a-fA-F]{6}$' } }),
  aviso: objeto({ ativo: booleano, mensagem: texto, tipo: enumerado(TIPOS_AVISO), inicio: dataOuNulo, fim: dataOuNulo }),
  estiloHorarios: enumerado(ESTILOS_HORARIOS),
  grade: enumerado(GRADES_MINUTOS),
  intervaloAtendimentoMin: inteiroNaoNegativo,
  modoAgenda: enumerado(MODOS_AGENDA),
  janelaSequencia: inteiroNaoNegativo,
  modoConfirmacao: enumerado(MODOS_CONFIRMACAO),
  clienteEscolheBarbeiro: booleano,
  diasParaAgendar: { bsonType: 'int', minimum: 1 },
  limiteAgendamentosAtivos: inteiroNaoNegativo,
  whatsappBarbearia: texto,
  enderecoBarbearia: texto,
  prazoLiberacaoMin: inteiroNaoNegativo,
  notificacoes: enumerado(NOTIFICACOES_EQUIPE),
  funcionamento: lista(objeto({ diaSemana: { bsonType: 'int', minimum: 0, maximum: 6 }, expediente: { anyOf: [{ bsonType: 'null' }, intervaloDoDia()] } })),
  fusoHorario: textoNaoVazio,
})

const categorias = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  nome: textoNaoVazio,
  ordem: inteiroNaoNegativo,
  subcategorias: lista(textoNaoVazio),
  ativa: booleano,
})

const opcaoDePergunta = (): EsquemaBson => objeto({ rotulo: textoNaoVazio, ajusteDuracaoMin: { bsonType: 'int' }, ajustePreco: { bsonType: ['int', 'long', 'double', 'decimal'] } })

const perguntaDeServico = (): EsquemaBson => objeto({ id: textoNaoVazio, enunciado: textoNaoVazio, opcoes: lista(opcaoDePergunta()) })

const servicos = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  categoriaId: idDoMongo,
  subcategoria: textoOuNulo,
  nome: textoNaoVazio,
  descricao: texto,
  preco: numeroNaoNegativo,
  duracaoBaseMin: { bsonType: 'int', minimum: 1 },
  ordem: inteiroNaoNegativo,
  ativo: booleano,
  restricaoCombinacao: lista(texto),
  perguntas: lista(perguntaDeServico()),
})

const equipeObrigatoria = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  nome: textoNaoVazio,
  email: textoNaoVazio,
  senhaHash: textoNaoVazio,
  papel: enumerado(PAPEIS),
  ativo: booleano,
  atende: booleano,
  horarios: lista(horarioSemanal()),
  folgas: lista(objeto({ data: { bsonType: 'string', pattern: '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' }, motivo: texto })),
  permissoes: objeto({ recebeAvisos: booleano, confirmaContato: booleano }),
  criadoEm: data,
})

/** `corDoPainel` é opcional: membro antigo não tem o campo até escolher uma cor. */
const equipe = {
  ...equipeObrigatoria,
  properties: { ...(equipeObrigatoria.properties as Record<string, EsquemaBson>), corDoPainel: { bsonType: 'string', pattern: '^#[0-9a-fA-F]{6}$' } },
}

const servicoReservado = (): EsquemaBson =>
  objeto({
    servicoId: idDoMongo,
    nome: textoNaoVazio,
    preco: numeroNaoNegativo,
    duracaoMin: { bsonType: 'int', minimum: 1 },
    respostas: lista(objeto({ pergunta: textoNaoVazio, opcao: textoNaoVazio })),
  })

const blocoDeAgendamento = (): EsquemaBson =>
  objeto({
    pessoa: textoNaoVazio,
    barbeiroId: { bsonType: ['objectId', 'null'] },
    inicio: data,
    fim: data,
    servicos: lista(servicoReservado()),
  })

const agendamentos = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  codigo: textoNaoVazio,
  clienteId: textoNaoVazio,
  status: enumerado(STATUS_AGENDAMENTO),
  blocos: { bsonType: 'array', minItems: 1, items: blocoDeAgendamento() },
  duracaoMin: { bsonType: 'int', minimum: 1 },
  preco: numeroNaoNegativo,
  criadoEm: data,
})

const clientes = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  clienteId: textoNaoVazio,
  nome: textoNaoVazio,
  telefoneCifrado: textoNaoVazio,
  contatoConfirmadoEm: dataOuNulo,
  contatoConfirmadoPor: { bsonType: ['objectId', 'null'] },
  criadoEm: data,
})

/** Um documento por tenant, só para a transação de agendar ter onde escrever (ver `criarSeLivre`). */
const travasAgenda = objeto({ _id: idDoMongo, tenant: textoNaoVazio, versao: inteiroNaoNegativo })

/** Resumo de um mês encerrado (ver `EstatisticaMensalDoc`). */
const estatisticasMensais = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  mes: { bsonType: 'string', pattern: '^[0-9]{4}-(0[1-9]|1[0-2])$' },
  servicos: lista(objeto({ servicoId: idDoMongo, nome: textoNaoVazio, quantidade: inteiroNaoNegativo, receita: numeroNaoNegativo })),
  fechadoEm: data,
})

/** Inscrição de um aparelho no Web Push (ver `InscricaoPushDoc`). */
const inscricoesPush = objeto({
  _id: idDoMongo,
  tenant: textoNaoVazio,
  tipo: enumerado(['CLIENTE', 'EQUIPE']),
  donoId: textoNaoVazio,
  endpoint: textoNaoVazio,
  chaveP256dh: textoNaoVazio,
  chaveAuth: textoNaoVazio,
  criadoEm: data,
})

export const ESQUEMAS_POR_COLECAO = { barbearias, configuracoes, categorias, servicos, equipe, agendamentos, clientes, travasAgenda, estatisticasMensais, inscricoesPush } as const

export type NomeColecao = keyof typeof ESQUEMAS_POR_COLECAO
