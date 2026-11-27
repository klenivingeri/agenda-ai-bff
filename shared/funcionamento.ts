import type { FuncionamentoDiaDto, HorarioSemanalDto } from './contracts.ts'

const diaAberto = (diaSemana: number): FuncionamentoDiaDto => ({ diaSemana, expediente: { inicio: '09:00', fim: '19:00' } })

/** Barbearia nova (e a criada antes deste campo existir) abre de segunda a sábado, das 9h às 19h. */
export const FUNCIONAMENTO_PADRAO: readonly FuncionamentoDiaDto[] = [0, 1, 2, 3, 4, 5, 6].map((diaSemana) =>
  diaSemana === 0 ? { diaSemana, expediente: null } : diaAberto(diaSemana),
)

/**
 * Primeiro dia em que o barbeiro trabalha fora do funcionamento da barbearia (fechada, entrando antes ou saindo depois), ou `null`.
 * "HH:mm" compara certo como texto.
 * @example diaForaDoFuncionamento(horarios, FUNCIONAMENTO_PADRAO) // { diaSemana: 0, ... } se trabalha no domingo
 */
export function diaForaDoFuncionamento(horarios: readonly HorarioSemanalDto[], funcionamento: readonly FuncionamentoDiaDto[]): HorarioSemanalDto | null {
  return (
    horarios.find(({ diaSemana, expediente }) => {
      if (!expediente) return false
      const aberto = funcionamento.find((dia) => dia.diaSemana === diaSemana)?.expediente
      return !aberto || expediente.inicio < aberto.inicio || expediente.fim > aberto.fim
    }) ?? null
  )
}
