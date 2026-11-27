import {
  LIMITES_EQUIPE,
  PAPEIS,
  SENHA_MINIMA,
  type FolgaDto,
  type HorarioSemanalDto,
  type IntervaloDoDiaDto,
  type MembroPedidoDto,
  type NovoMembroPedidoDto,
  type PermissoesDto,
  type RedefinirSenhaPedidoDto,
} from '../../../shared/contracts.ts'
import { campoInvalido, lerBooleano, lerEnumerado, lerLista, lerNumero, lerObjeto, lerTexto, lerTextoLivre, lerTextoNoFormato } from './leituraDeCampos.ts'
import { horaEmMinutos as emMinutos } from './disponibilidade/tempoLocal.ts'
import { normalizarEmail } from './provisionamento.ts'

const FORMATO_HORA = /^([01]\d|2[0-3]):[0-5]\d$/
const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/

function lerIntervalo(valor: unknown, campo: string): IntervaloDoDiaDto {
  const dados = lerObjeto(valor, campo)
  const inicio = lerTextoNoFormato(dados.inicio, `${campo}.inicio`, FORMATO_HORA, 'hora "HH:mm" (ex.: 09:00)')
  const fim = lerTextoNoFormato(dados.fim, `${campo}.fim`, FORMATO_HORA, 'hora "HH:mm" (ex.: 18:00)')
  if (emMinutos(fim) > emMinutos(inicio)) return { inicio, fim }
  throw campoInvalido(`${campo}.fim`, fim, `hora depois do início (${inicio})`)
}

export function lerIntervaloOuNulo(valor: unknown, campo: string): IntervaloDoDiaDto | null {
  return valor === null ? null : lerIntervalo(valor, campo)
}

/** O almoço tem de caber dentro do expediente; sem expediente (folga fixa) não há almoço. */
function conferirAlmoco(horario: HorarioSemanalDto): void {
  const { expediente, almoco } = horario
  if (!almoco) return
  const cabe = expediente && emMinutos(almoco.inicio) >= emMinutos(expediente.inicio) && emMinutos(almoco.fim) <= emMinutos(expediente.fim)
  if (cabe) return
  throw campoInvalido('horarios.almoco', `${almoco.inicio}-${almoco.fim}`, 'almoço dentro do expediente do mesmo dia')
}

function lerHorario(valor: unknown): HorarioSemanalDto {
  const dados = lerObjeto(valor, 'horarios')
  const horario = {
    diaSemana: lerNumero(dados.diaSemana, 'horarios.diaSemana', { minimo: 0, maximo: 6, inteiro: true }),
    expediente: lerIntervaloOuNulo(dados.expediente, 'horarios.expediente'),
    almoco: lerIntervaloOuNulo(dados.almoco, 'horarios.almoco'),
  }
  conferirAlmoco(horario)
  return horario
}

/** No máximo um horário por dia da semana, em ordem de domingo a sábado. */
function lerHorarios(valor: unknown): HorarioSemanalDto[] {
  const horarios = lerLista(valor, 'horarios', 7).map(lerHorario)
  const repetido = horarios.find((horario, indice) => horarios.findIndex((outro) => outro.diaSemana === horario.diaSemana) !== indice)
  if (repetido) throw campoInvalido('horarios.diaSemana', repetido.diaSemana, 'um horário por dia da semana (sem repetir)')
  return horarios.sort((a, b) => a.diaSemana - b.diaSemana)
}

/** Data de calendário real: "2026-02-30" tem o formato certo, mas não existe. */
function lerData(valor: unknown): string {
  const data = lerTextoNoFormato(valor, 'folgas.data', FORMATO_DATA, 'data "AAAA-MM-DD" (ex.: 2026-12-25)')
  if (new Date(`${data}T00:00:00Z`).toISOString().startsWith(data)) return data
  throw campoInvalido('folgas.data', valor, 'data que exista no calendário')
}

function lerFolga(valor: unknown): FolgaDto {
  const dados = lerObjeto(valor, 'folgas')
  return { data: lerData(dados.data), motivo: lerTextoLivre(dados.motivo, 'folgas.motivo', LIMITES_EQUIPE.motivoFolga) }
}

/** Folgas sem dia repetido, da mais antiga para a mais nova. */
function lerFolgas(valor: unknown): FolgaDto[] {
  const folgas = lerLista(valor, 'folgas', LIMITES_EQUIPE.folgas).map(lerFolga)
  const repetida = folgas.find((folga, indice) => folgas.findIndex((outra) => outra.data === folga.data) !== indice)
  if (repetida) throw campoInvalido('folgas.data', repetida.data, 'um dia de folga só uma vez (sem repetir)')
  return folgas.sort((a, b) => a.data.localeCompare(b.data))
}

function lerPermissoes(valor: unknown): PermissoesDto {
  const dados = lerObjeto(valor, 'permissoes')
  return { recebeAvisos: lerBooleano(dados.recebeAvisos, 'permissoes.recebeAvisos'), confirmaContato: lerBooleano(dados.confirmaContato, 'permissoes.confirmaContato') }
}

function lerDadosDoMembro(dados: Record<string, unknown>): MembroPedidoDto {
  return {
    nome: lerTexto(dados.nome, 'nome', LIMITES_EQUIPE.nome),
    papel: lerEnumerado(dados.papel, 'papel', PAPEIS),
    ativo: lerBooleano(dados.ativo, 'ativo'),
    atende: lerBooleano(dados.atende, 'atende'),
    horarios: lerHorarios(dados.horarios),
    folgas: lerFolgas(dados.folgas),
    permissoes: lerPermissoes(dados.permissoes),
  }
}

/** Senha nova: o tamanho mínimo vale já no pedido, e o máximo evita derivar chave de texto gigante. */
function lerSenhaNova(valor: unknown, campo: string): string {
  if (typeof valor === 'string' && valor.length >= SENHA_MINIMA && valor.length <= LIMITES_EQUIPE.senhaMaxima) return valor
  const tamanho = typeof valor === 'string' ? `${valor.length} caracteres` : typeof valor
  throw campoInvalido(campo, tamanho, `texto de ${SENHA_MINIMA} a ${LIMITES_EQUIPE.senhaMaxima} caracteres`)
}

function lerEmail(valor: unknown): string {
  try {
    return normalizarEmail(typeof valor === 'string' ? valor : '')
  } catch {
    throw campoInvalido('email', valor, 'e-mail no formato nome@dominio.com')
  }
}

/** Valida PUT /painel/equipe/:id. */
export function lerMembroEdicao(corpo: unknown): MembroPedidoDto {
  return lerDadosDoMembro(lerObjeto(corpo, 'corpo'))
}

/** Valida POST /painel/equipe. */
export function lerMembroNovo(corpo: unknown): NovoMembroPedidoDto {
  const dados = lerObjeto(corpo, 'corpo')
  return { ...lerDadosDoMembro(dados), email: lerEmail(dados.email), senha: lerSenhaNova(dados.senha, 'senha') }
}

/** Valida POST /painel/equipe/:id/senha. */
export function lerRedefinicaoDeSenha(corpo: unknown): RedefinirSenhaPedidoDto {
  return { novaSenha: lerSenhaNova(lerObjeto(corpo, 'corpo').novaSenha, 'novaSenha') }
}
