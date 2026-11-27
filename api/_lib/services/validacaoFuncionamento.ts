import type { FuncionamentoDiaDto } from '../../../shared/contracts.ts'
import { campoInvalido, lerLista, lerNumero, lerObjeto } from './leituraDeCampos.ts'
import { lerIntervaloOuNulo } from './validacaoEquipe.ts'

function lerDia(valor: unknown): FuncionamentoDiaDto {
  const dados = lerObjeto(valor, 'funcionamento')
  return {
    diaSemana: lerNumero(dados.diaSemana, 'funcionamento.diaSemana', { minimo: 0, maximo: 6, inteiro: true }),
    expediente: lerIntervaloOuNulo(dados.expediente, 'funcionamento.expediente'),
  }
}

/** Os 7 dias da semana, cada um uma vez, de domingo a sábado. */
export function lerFuncionamento(valor: unknown): FuncionamentoDiaDto[] {
  const dias = lerLista(valor, 'funcionamento', 7).map(lerDia)
  const repetido = dias.find((dia, indice) => dias.findIndex((outro) => outro.diaSemana === dia.diaSemana) !== indice)
  if (repetido) throw campoInvalido('funcionamento.diaSemana', repetido.diaSemana, 'um horário por dia da semana (sem repetir)')
  if (dias.length !== 7) throw campoInvalido('funcionamento', `${dias.length} dias`, 'os 7 dias da semana')
  return dias.sort((a, b) => a.diaSemana - b.diaSemana)
}
