import { diaDaSemana } from '../../shared/calendario.ts'
import type { BarbeiroPublicoDto, DiaDeHorariosDto } from '../../shared/contracts.ts'

const trabalhaNoDia = (barbeiro: BarbeiroPublicoDto, diaSemana: number): boolean =>
  barbeiro.horarios.some((horario) => horario.diaSemana === diaSemana && horario.expediente !== null)

/**
 * A barbearia (ou o barbeiro escolhido) não atende neste dia da semana. Só olha a escala semanal: folga em
 * data específica não vai para o site público, então esse dia aparece apenas como "sem horários".
 */
export function diaFechado(data: string, barbeiros: readonly BarbeiroPublicoDto[], barbeiroId: string | null): boolean {
  const consultados = barbeiroId === null ? barbeiros : barbeiros.filter((barbeiro) => barbeiro.id === barbeiroId)
  const diaSemana = diaDaSemana(data)
  return !consultados.some((barbeiro) => trabalhaNoDia(barbeiro, diaSemana))
}

/** Posição do próximo dia, depois de `indiceAtual`, que tem horário livre; `null` se nenhum tem. */
export function proximoDiaComVaga(dias: readonly DiaDeHorariosDto[], indiceAtual: number): number | null {
  const posicao = dias.findIndex((dia, indice) => indice > indiceAtual && dia.horarios.length > 0)
  return posicao === -1 ? null : posicao
}

/** Nenhum dos dias mostrados tem horário livre. */
export function semanaSemVagas(dias: readonly DiaDeHorariosDto[]): boolean {
  return dias.every((dia) => dia.horarios.length === 0)
}
