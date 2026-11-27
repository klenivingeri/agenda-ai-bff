import { diaForaDoFuncionamento } from '../../../shared/funcionamento.ts'
import type { FuncionamentoDiaDto, HorarioSemanalDto } from '../../../shared/contracts.ts'
import { ErroHttp } from '../http/ErroHttp.ts'

/** O barbeiro só trabalha com a barbearia aberta: expediente fora do funcionamento é recusado. */
export function exigirDentroDoFuncionamento(horarios: readonly HorarioSemanalDto[], funcionamento: readonly FuncionamentoDiaDto[]): void {
  const fora = diaForaDoFuncionamento(horarios, funcionamento)
  if (!fora?.expediente) return
  const aberto = funcionamento.find((dia) => dia.diaSemana === fora.diaSemana)?.expediente
  const esperado = aberto ? `expediente dentro do funcionamento da barbearia (${aberto.inicio}-${aberto.fim})` : 'dia em que a barbearia abre'
  throw new ErroHttp(400, 'FORA_DO_FUNCIONAMENTO', `Dia ${fora.diaSemana} fora do funcionamento (recebido: ${fora.expediente.inicio}-${fora.expediente.fim}). Esperado: ${esperado}.`)
}
