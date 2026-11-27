import type { FuncionamentoDiaDto } from '../../../../shared/contracts.ts'
import { DIAS_DA_SEMANA } from '../equipe/camposDoMembro.ts'

/** Um dia no formulário. Início e fim ficam guardados mesmo com a barbearia fechada, para reabrir sem redigitar. */
export interface CamposDoFuncionamento {
  aberto: boolean
  inicio: string
  fim: string
}

const HORARIO_AO_REABRIR = { inicio: '09:00', fim: '19:00' }

export const camposDoFuncionamento = (dias: readonly FuncionamentoDiaDto[]): CamposDoFuncionamento[] =>
  DIAS_DA_SEMANA.map((_nome, indice) => {
    const expediente = dias.find((dia) => dia.diaSemana === indice)?.expediente ?? null
    return { aberto: expediente !== null, ...(expediente ?? HORARIO_AO_REABRIR) }
  })

/** "HH:mm" compara certo como texto, então basta `<=`. */
function lerDia(nome: string, dia: CamposDoFuncionamento, diaSemana: number): FuncionamentoDiaDto {
  if (!dia.aberto) return { diaSemana, expediente: null }
  if (dia.inicio !== '' && dia.fim > dia.inicio) return { diaSemana, expediente: { inicio: dia.inicio, fim: dia.fim } }
  throw new Error(`${nome}: a barbearia precisa abrir e fechar depois (recebido: ${JSON.stringify(`${dia.inicio}-${dia.fim}`)}).`)
}

export const paraFuncionamentoPedido = (dias: readonly CamposDoFuncionamento[]): FuncionamentoDiaDto[] =>
  dias.map((dia, indice) => lerDia(DIAS_DA_SEMANA[indice] ?? `Dia ${indice}`, dia, indice))
