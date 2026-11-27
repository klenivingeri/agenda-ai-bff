import { diaForaDoFuncionamento } from '../../../../shared/funcionamento.ts'
import {
  LIMITES_EQUIPE,
  SENHA_MINIMA,
  type FolgaDto,
  type FuncionamentoDiaDto,
  type HorarioSemanalDto,
  type MembroAdminDto,
  type MembroPedidoDto,
  type NovoMembroPedidoDto,
  type Papel,
} from '../../../../shared/contracts.ts'

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'] as const

/** Um dia da semana no formulário. Os horários ficam guardados mesmo com `trabalha` desligado, para religar sem redigitar. */
export interface CamposDoDia {
  trabalha: boolean
  inicio: string
  fim: string
  almoca: boolean
  almocoInicio: string
  almocoFim: string
}

export interface CamposDoMembro {
  nome: string
  email: string
  senha: string
  papel: Papel
  ativo: boolean
  atende: boolean
  recebeAvisos: boolean
  confirmaContato: boolean
  /** Sempre 7, de domingo (0) a sábado (6). */
  dias: CamposDoDia[]
  folgas: FolgaDto[]
}

const diaPadrao = (trabalha: boolean): CamposDoDia => ({ trabalha, inicio: '09:00', fim: '18:00', almoca: true, almocoInicio: '12:00', almocoFim: '13:00' })

/** Membro novo herda o funcionamento da barbearia: abre e fecha junto, com almoço das 12h às 13h quando cabe no dia. */
function diaHerdado(funcionamento: readonly FuncionamentoDiaDto[], diaSemana: number): CamposDoDia {
  const expediente = funcionamento.find((dia) => dia.diaSemana === diaSemana)?.expediente
  if (!expediente) return diaPadrao(false)
  const base = diaPadrao(true)
  const almoca = base.almocoInicio >= expediente.inicio && base.almocoFim <= expediente.fim
  return { ...base, inicio: expediente.inicio, fim: expediente.fim, almoca }
}

const diasHerdados = (funcionamento: readonly FuncionamentoDiaDto[]): CamposDoDia[] => DIAS_DA_SEMANA.map((_nome, indice) => diaHerdado(funcionamento, indice))

function campoDoDia(horario: HorarioSemanalDto | undefined): CamposDoDia {
  const { expediente, almoco } = horario ?? { expediente: null, almoco: null }
  const base = diaPadrao(false)
  return {
    trabalha: expediente !== null,
    inicio: expediente?.inicio ?? base.inicio,
    fim: expediente?.fim ?? base.fim,
    almoca: almoco !== null,
    almocoInicio: almoco?.inicio ?? base.almocoInicio,
    almocoFim: almoco?.fim ?? base.almocoFim,
  }
}

const diasDoMembro = (horarios: readonly HorarioSemanalDto[]): CamposDoDia[] =>
  DIAS_DA_SEMANA.map((_nome, indice) => campoDoDia(horarios.find((horario) => horario.diaSemana === indice)))

/** `membro` nulo = convite: os dias vêm do `funcionamento` da barbearia. */
export function camposDoMembro(membro: MembroAdminDto | null, funcionamento: readonly FuncionamentoDiaDto[]): CamposDoMembro {
  return {
    nome: membro?.nome ?? '',
    email: membro?.email ?? '',
    senha: '',
    papel: membro?.papel ?? 'BARBER',
    ativo: membro?.ativo ?? true,
    atende: membro?.atende ?? true,
    recebeAvisos: membro?.permissoes.recebeAvisos ?? false,
    confirmaContato: membro?.permissoes.confirmaContato ?? false,
    dias: membro ? diasDoMembro(membro.horarios) : diasHerdados(funcionamento),
    folgas: membro?.folgas ?? [],
  }
}

/** "HH:mm" compara certo como texto, então basta `<`. */
function conferirDia(nome: string, dia: CamposDoDia): void {
  if (!dia.trabalha) return
  if (dia.inicio === '' || dia.fim === '' || dia.fim <= dia.inicio) throw new Error(`${nome}: o expediente precisa ter início e um fim depois dele (recebido: ${JSON.stringify(`${dia.inicio}-${dia.fim}`)}).`)
  if (!dia.almoca) return
  const cabe = dia.almocoInicio >= dia.inicio && dia.almocoFim <= dia.fim && dia.almocoFim > dia.almocoInicio
  if (!cabe) throw new Error(`${nome}: o almoço precisa ficar dentro do expediente (recebido: ${JSON.stringify(`${dia.almocoInicio}-${dia.almocoFim}`)}).`)
}

function paraHorario(dia: CamposDoDia, diaSemana: number): HorarioSemanalDto {
  const expediente = dia.trabalha ? { inicio: dia.inicio, fim: dia.fim } : null
  const almoco = dia.trabalha && dia.almoca ? { inicio: dia.almocoInicio, fim: dia.almocoFim } : null
  return { diaSemana, expediente, almoco }
}

function lerFolgas(folgas: readonly FolgaDto[]): FolgaDto[] {
  const vazia = folgas.findIndex((folga) => folga.data === '')
  if (vazia !== -1) throw new Error(`Folga ${vazia + 1}: escolha a data ou remova a folga.`)
  const repetida = folgas.find((folga, indice) => folgas.findIndex((outra) => outra.data === folga.data) !== indice)
  if (repetida) throw new Error(`Folga: o dia ${repetida.data} aparece mais de uma vez (recebido: 2 folgas no mesmo dia).`)
  return folgas.map((folga) => ({ data: folga.data, motivo: folga.motivo.trim() }))
}

/** O barbeiro não trabalha com a barbearia fechada: a mensagem diz o dia e o horário recebido. */
function conferirFuncionamento(horarios: readonly HorarioSemanalDto[], funcionamento: readonly FuncionamentoDiaDto[]): void {
  const fora = diaForaDoFuncionamento(horarios, funcionamento)
  if (!fora?.expediente) return
  const aberto = funcionamento.find((dia) => dia.diaSemana === fora.diaSemana)?.expediente
  const esperado = aberto ? `dentro de ${aberto.inicio}-${aberto.fim}` : 'em dia que a barbearia abre'
  throw new Error(`${DIAS_DA_SEMANA[fora.diaSemana]}: o expediente precisa ficar dentro do horário da barbearia (recebido: ${fora.expediente.inicio}-${fora.expediente.fim}; esperado ${esperado}).`)
}

/** Confere o básico para dar resposta imediata; o BFF valida tudo de novo. */
export function paraMembroPedido(campos: CamposDoMembro, funcionamento: readonly FuncionamentoDiaDto[]): MembroPedidoDto {
  const nome = campos.nome.trim()
  if (!nome) throw new Error('Informe o nome.')
  campos.dias.forEach((dia, indice) => conferirDia(DIAS_DA_SEMANA[indice] ?? `Dia ${indice}`, dia))
  const horarios = campos.dias.map(paraHorario)
  conferirFuncionamento(horarios, funcionamento)
  return {
    nome,
    papel: campos.papel,
    ativo: campos.ativo,
    atende: campos.atende,
    horarios,
    folgas: lerFolgas(campos.folgas),
    permissoes: { recebeAvisos: campos.recebeAvisos, confirmaContato: campos.confirmaContato },
  }
}

/** Senha de quem está sendo convidado, conferida antes de enviar. */
export function lerSenhaDigitada(senha: string): string {
  if (senha.length >= SENHA_MINIMA && senha.length <= LIMITES_EQUIPE.senhaMaxima) return senha
  throw new Error(`Senha: informe de ${SENHA_MINIMA} a ${LIMITES_EQUIPE.senhaMaxima} caracteres (recebido: ${senha.length}).`)
}

export function paraNovoMembroPedido(campos: CamposDoMembro, funcionamento: readonly FuncionamentoDiaDto[]): NovoMembroPedidoDto {
  const email = campos.email.trim()
  if (!email.includes('@')) throw new Error(`E-mail: informe no formato nome@dominio.com (recebido: ${JSON.stringify(campos.email)}).`)
  return { ...paraMembroPedido(campos, funcionamento), email, senha: lerSenhaDigitada(campos.senha) }
}
