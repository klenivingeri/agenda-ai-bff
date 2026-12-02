import type { FuncionamentoDiaDto } from '../../shared/contracts.ts'

const NOMES_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/**
 * Dia da semana de uma data "AAAA-MM-DD" (0 = domingo ... 6 = sábado). A data já é do fuso da barbearia,
 * então a conta é feita em UTC para o fuso do aparelho não puxar o dia para o lado.
 */
export function diaDaSemana(data: string): number {
  const [ano, mes, dia] = data.split('-').map(Number)
  if (!ano || !mes || !dia) throw new Error(`Data inválida (recebido: ${JSON.stringify(data)}). Formato esperado: "AAAA-MM-DD".`)
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
}

/**
 * Funcionamento de hoje no fuso da barbearia: "Hoje: 09:00 às 19:00" ou "Fechado hoje".
 * Exemplo: `descreverFuncionamentoDeHoje(site.configuracao.funcionamento, 'America/Sao_Paulo', new Date())`.
 */
export function descreverFuncionamentoDeHoje(funcionamento: readonly FuncionamentoDiaDto[], fuso: string, agora: Date): string {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(agora)
  const expediente = funcionamento.find((dia) => dia.diaSemana === diaDaSemana(hoje))?.expediente
  return expediente ? `Hoje: ${expediente.inicio} às ${expediente.fim}` : 'Fechado hoje'
}

/** "domingo, 22 de novembro" de uma data "AAAA-MM-DD". Lido em UTC porque a data já é do fuso da barbearia. */
export function descreverDia(data: string): string {
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(Date.UTC(ano, mes - 1, dia)))
}

/** "novembro de 2026" do mês de uma data "AAAA-MM-DD". */
export function descreverMes(data: string): string {
  const [ano = 0, mes = 1] = data.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(ano, mes - 1, 1)))
}

/** "dom, 22 de nov" de uma data "AAAA-MM-DD": a versão curta de `descreverDia`. */
export function descreverDiaCurto(data: string): string {
  const [ano = 0, mes = 1, dia = 1] = data.split('-').map(Number)
  const texto = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(Date.UTC(ano, mes - 1, dia)))
  return texto.replaceAll('.', '')
}

/** "09:00" de um instante ISO, lido no fuso da barbearia (e não no do aparelho). */
export function horaNoFuso(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
}

/** "domingo, 22 de novembro, 09:00". Exemplo: `descreverInstante('2026-11-22T12:00:00.000Z', 'America/Sao_Paulo')`. */
export function descreverInstante(iso: string, fuso: string): string {
  const dia = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso))
  return `${dia}, ${horaNoFuso(iso, fuso)}`
}

/** "23 · segunda-feira · 10:00": para linhas que já estão sob o título do mês. Lido no fuso da barbearia. Exemplo: `descreverDiaEHora('2026-11-23T13:00:00.000Z', 'America/Sao_Paulo')`. */
export function descreverDiaEHora(iso: string, fuso: string): string {
  const partes = (opcoes: Intl.DateTimeFormatOptions): string => new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, ...opcoes }).format(new Date(iso))
  return `${partes({ day: 'numeric' })} · ${partes({ weekday: 'long' })} · ${horaNoFuso(iso, fuso)}`
}

/** "Qua" para "2026-12-02": o dia da semana com 3 letras. */
export function nomeCurtoDoDia(data: string): string {
  return NOMES_CURTOS[diaDaSemana(data)] ?? ''
}

/** "Hoje 21/11", "Amanhã 22/11", "Seg 23/11". `indice` é a posição do dia na semana mostrada (0 = hoje). */
export function rotuloDoDia(data: string, indice: number): string {
  const [, mes, dia] = data.split('-')
  const curta = `${dia}/${mes}`
  if (indice === 0) return `Hoje ${curta}`
  if (indice === 1) return `Amanhã ${curta}`
  return `${NOMES_CURTOS[diaDaSemana(data)]} ${curta}`
}

/** "2026-11-22" de um instante ISO, lido no fuso da barbearia (e não no do aparelho). */
export function diaNoFuso(iso: string, fuso: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: fuso }).format(new Date(iso))
}
