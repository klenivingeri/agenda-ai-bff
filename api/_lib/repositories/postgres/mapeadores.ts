import { ObjectId } from '../../models/objectId.ts'
import { GRADES_MINUTOS, type GradeMinutos, type StatusAgendamento } from '../../../../shared/contracts.ts'
import type {
  AgendamentoDoc,
  AssinaturaDoc,
  AvisoDoc,
  BarbeariaDoc,
  BlocoAgendamentoDoc,
  CategoriaDoc,
  ClienteDoc,
  ConfiguracaoDoc,
  EstatisticaMensalDoc,
  InscricaoPushDoc,
  MembroEquipeDoc,
  ServicoDoc,
  ServicoDoMesDoc,
  ServicoReservadoDoc,
} from '../../models/documentos.ts'

/**
 * Tradução entre as linhas do PostgreSQL e os documentos que os services já usam. Os services seguem com `ObjectId`
 * e `Date`: o id vira o texto hexadecimal na coluna, e o que está em JSONB guarda data como texto ISO, revivido aqui.
 * O JSONB só é gravado por este código (via `JSON.stringify` dos próprios documentos), então a leitura confia no formato.
 */

const paraData = (iso: string): Date => new Date(iso)
const paraDataOuNulo = (iso: string | null): Date | null => (iso === null ? null : new Date(iso))
const paraObjectId = (hex: string): ObjectId => new ObjectId(hex)
const paraObjectIdOuNulo = (hex: string | null): ObjectId | null => (hex === null ? null : new ObjectId(hex))

/** Serializa para uma coluna JSONB. Sempre texto: o `pg` converteria um array em array do Postgres, e não em JSON. */
export const emJson = (valor: unknown): string => JSON.stringify(valor)

type EmJson<Doc, Campos extends keyof Doc, Texto> = Omit<Doc, Campos> & { [Campo in Campos]: Texto }

type AssinaturaEmJson = EmJson<AssinaturaDoc, 'inicio' | 'validaAte', string>

export interface LinhaBarbearia {
  id: string
  tenant: string
  nome: string
  ativa: boolean
  criado_em: Date
  google_client_id: string | null
  vapid_public_key: string | null
  vapid_privada_cifrada: string | null
  assinatura: AssinaturaEmJson | null
  na_vitrine: boolean
  dominios: string[]
}

function assinaturaDeJson(assinatura: AssinaturaEmJson | null): AssinaturaDoc | undefined {
  if (!assinatura) return undefined
  return { ...assinatura, inicio: paraData(assinatura.inicio), validaAte: paraData(assinatura.validaAte) }
}

export function barbeariaDeLinha(linha: LinhaBarbearia): BarbeariaDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, nome: linha.nome, ativa: linha.ativa, criadoEm: linha.criado_em, dominios: linha.dominios,
    naVitrine: linha.na_vitrine,
    googleClientId: linha.google_client_id ?? undefined,
    vapidPublicKey: linha.vapid_public_key ?? undefined,
    vapidPrivadaCifrada: linha.vapid_privada_cifrada ?? undefined,
    assinatura: assinaturaDeJson(linha.assinatura),
  }
}

type AvisoEmJson = EmJson<AvisoDoc, 'inicio' | 'fim', string | null>
/** `exigeLoginParaAgendar` é opcional aqui: configurações gravadas antes do campo existir não o têm. */
/** Campos opcionais: configurações gravadas antes de existirem, ou do estilo Compacto e da grade de 45 min (removidos). */
type ConteudoDaConfiguracao = Omit<ConfiguracaoDoc, '_id' | 'tenant' | 'aviso' | 'exigeLoginParaAgendar' | 'grade' | 'ultrapassaGrade'> & {
  aviso: AvisoEmJson
  exigeLoginParaAgendar?: boolean
  ultrapassaGrade?: boolean
  grade: number
  estiloHorarios?: string
}

/** Quem usava o Compacto ou a grade de 45 min volta para a grade de 60 min. */
function gradeVigente(estiloHorarios: string | undefined, grade: number): GradeMinutos {
  const removida = estiloHorarios === 'COMPACTO' || !GRADES_MINUTOS.some((opcao) => opcao === grade)
  return removida ? 60 : (grade as GradeMinutos)
}

export interface LinhaConfiguracao {
  id: string
  tenant: string
  conteudo: ConteudoDaConfiguracao
}

export function configuracaoDeLinha(linha: LinhaConfiguracao): ConfiguracaoDoc {
  const { aviso } = linha.conteudo
  const avisoRevivido = { ...aviso, inicio: paraDataOuNulo(aviso.inicio), fim: paraDataOuNulo(aviso.fim) }
  // Configurações gravadas antes do campo existir não o têm: o padrão é não exigir login e o serviço ocupar a duração inteira.
  const { estiloHorarios, ...conteudo } = linha.conteudo
  return { ...conteudo, grade: gradeVigente(estiloHorarios, conteudo.grade), ultrapassaGrade: conteudo.ultrapassaGrade ?? false, exigeLoginParaAgendar: conteudo.exigeLoginParaAgendar ?? false, _id: paraObjectId(linha.id), tenant: linha.tenant, aviso: avisoRevivido }
}

/** Tudo da configuração, menos o que já tem coluna própria (`_id` e `tenant`). */
export function conteudoDaConfiguracao(configuracao: ConfiguracaoDoc): string {
  return emJson({ ...configuracao, _id: undefined, tenant: undefined })
}

export interface LinhaCategoria {
  id: string
  tenant: string
  nome: string
  ordem: number
  subcategorias: string[]
  ativa: boolean
}

export function categoriaDeLinha(linha: LinhaCategoria): CategoriaDoc {
  return { _id: paraObjectId(linha.id), tenant: linha.tenant, nome: linha.nome, ordem: linha.ordem, subcategorias: linha.subcategorias, ativa: linha.ativa }
}

export interface LinhaServico {
  id: string
  tenant: string
  categoria_id: string
  subcategoria: string | null
  nome: string
  descricao: string
  /** `numeric` volta do `pg` como texto ('42.50'). */
  preco: string
  duracao_base_min: number
  ordem: number
  ativo: boolean
  restricao_combinacao: string[]
  perguntas: ServicoDoc['perguntas']
}

export function servicoDeLinha(linha: LinhaServico): ServicoDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, categoriaId: paraObjectId(linha.categoria_id), subcategoria: linha.subcategoria,
    nome: linha.nome, descricao: linha.descricao, preco: Number(linha.preco), duracaoBaseMin: linha.duracao_base_min, ordem: linha.ordem,
    ativo: linha.ativo, restricaoCombinacao: linha.restricao_combinacao, perguntas: linha.perguntas,
  }
}

export interface LinhaMembro {
  id: string
  tenant: string
  nome: string
  email: string
  google_sub: string | null
  papel: MembroEquipeDoc['papel']
  ativo: boolean
  atende: boolean
  horarios: MembroEquipeDoc['horarios']
  folgas: MembroEquipeDoc['folgas']
  permissoes: MembroEquipeDoc['permissoes']
  cor_do_painel: string | null
  termos_versao: string | null
  termos_aceitos_em: Date | null
  criado_em: Date
}

export function membroDeLinha(linha: LinhaMembro): MembroEquipeDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, nome: linha.nome, email: linha.email, papel: linha.papel,
    ativo: linha.ativo, atende: linha.atende, horarios: linha.horarios, folgas: linha.folgas, permissoes: linha.permissoes,
    googleSub: linha.google_sub ?? undefined, corDoPainel: linha.cor_do_painel ?? undefined, criadoEm: linha.criado_em,
    termosAceitos: linha.termos_versao && linha.termos_aceitos_em ? { versao: linha.termos_versao, em: linha.termos_aceitos_em } : undefined,
  }
}

type ServicoReservadoEmJson = Omit<ServicoReservadoDoc, 'servicoId'> & { servicoId: string }
type BlocoEmJson = Omit<BlocoAgendamentoDoc, 'barbeiroId' | 'inicio' | 'fim' | 'servicos'> & {
  barbeiroId: string | null
  inicio: string
  fim: string
  servicos: ServicoReservadoEmJson[]
}

export interface LinhaAgendamento {
  id: string
  tenant: string
  codigo: string
  cliente_id: string
  status: StatusAgendamento
  duracao_min: number
  /** `numeric` volta do `pg` como texto ('42.50'). */
  preco: string
  criado_em: Date
  blocos: BlocoEmJson[]
  bloqueio: boolean
}

const servicoReservadoDeJson = (servico: ServicoReservadoEmJson): ServicoReservadoDoc => ({ ...servico, servicoId: paraObjectId(servico.servicoId) })

const blocoDeJson = (bloco: BlocoEmJson): BlocoAgendamentoDoc => ({
  ...bloco,
  barbeiroId: paraObjectIdOuNulo(bloco.barbeiroId),
  inicio: paraData(bloco.inicio),
  fim: paraData(bloco.fim),
  servicos: bloco.servicos.map(servicoReservadoDeJson),
})

export function agendamentoDeLinha(linha: LinhaAgendamento): AgendamentoDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, codigo: linha.codigo, clienteId: linha.cliente_id, status: linha.status,
    blocos: linha.blocos.map(blocoDeJson), duracaoMin: linha.duracao_min, preco: Number(linha.preco), criadoEm: linha.criado_em,
    ...(linha.bloqueio ? { bloqueio: true } : {}),
  }
}

/**
 * Menor início e maior fim dos blocos: as colunas `inicio` e `fim` da tabela, que só servem para filtrar por período.
 * Um agendamento sem bloco não tem lugar na agenda, então é erro (nunca deveria existir).
 */
export function periodoDosBlocos(agendamento: AgendamentoDoc): { inicio: Date; fim: Date } {
  const [primeiro, ...demais] = agendamento.blocos
  if (!primeiro) throw new Error(`Agendamento ${agendamento.codigo} sem blocos (recebido: ${agendamento.blocos.length}). Esperado: ao menos um bloco.`)
  const inicio = demais.reduce((menor, bloco) => (bloco.inicio < menor ? bloco.inicio : menor), primeiro.inicio)
  const fim = demais.reduce((maior, bloco) => (bloco.fim > maior ? bloco.fim : maior), primeiro.fim)
  return { inicio, fim }
}

export interface LinhaCliente {
  id: string
  tenant: string
  cliente_id: string
  nome: string
  telefone_cifrado: string
  telefone_hash: string | null
  email_cifrado: string | null
  google_sub: string | null
  criado_em: Date
}

export function clienteDeLinha(linha: LinhaCliente): ClienteDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, clienteId: linha.cliente_id, nome: linha.nome, telefoneCifrado: linha.telefone_cifrado,
    ...(linha.telefone_hash ? { telefoneHash: linha.telefone_hash } : {}),
    ...(linha.email_cifrado ? { emailCifrado: linha.email_cifrado } : {}),
    ...(linha.google_sub ? { googleSub: linha.google_sub } : {}),
    criadoEm: linha.criado_em,
  }
}

type ServicoDoMesEmJson = Omit<ServicoDoMesDoc, 'servicoId'> & { servicoId: string }

export interface LinhaEstatisticaMensal {
  id: string
  tenant: string
  mes: string
  servicos: ServicoDoMesEmJson[]
  fechado_em: Date
}

export function estatisticaMensalDeLinha(linha: LinhaEstatisticaMensal): EstatisticaMensalDoc {
  const servicos = linha.servicos.map((servico) => ({ ...servico, servicoId: paraObjectId(servico.servicoId) }))
  return { _id: paraObjectId(linha.id), tenant: linha.tenant, mes: linha.mes, servicos, fechadoEm: linha.fechado_em }
}

export interface LinhaInscricaoPush {
  id: string
  tenant: string
  tipo: InscricaoPushDoc['tipo']
  dono_id: string
  endpoint: string
  chave_p256dh: string
  chave_auth: string
  criado_em: Date
}

export function inscricaoPushDeLinha(linha: LinhaInscricaoPush): InscricaoPushDoc {
  return {
    _id: paraObjectId(linha.id), tenant: linha.tenant, tipo: linha.tipo, donoId: linha.dono_id, endpoint: linha.endpoint,
    chaveP256dh: linha.chave_p256dh, chaveAuth: linha.chave_auth, criadoEm: linha.criado_em,
  }
}
