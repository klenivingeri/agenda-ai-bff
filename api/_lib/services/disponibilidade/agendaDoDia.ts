import type { IntervaloDoDiaDto } from '../../../../shared/contracts.ts'
import type { MembroEquipeDoc } from '../../models/documentos.ts'
import type { Ocupacao } from '../../repositories/contratos.ts'
import type { AgendaDoDia, Faixa } from './tipos.ts'
import { diaDaSemana } from '../../../../shared/calendario.ts'
import { horaEmMinutos, instanteDeHoraLocal } from './tempoLocal.ts'

const MINUTOS_DO_DIA = 24 * 60

interface DiaDeCalculo {
  /** "AAAA-MM-DD" no fuso da barbearia. */
  data: string
  fuso: string
}

const faixaDe = (intervalo: IntervaloDoDiaDto): Faixa => ({ inicio: horaEmMinutos(intervalo.inicio), fim: horaEmMinutos(intervalo.fim) })

/**
 * Atendimentos do barbeiro, em minutos desde a meia-noite local do dia. Só os que tocam o dia entram.
 * Ocupação sem barbeiro (`barbeiroId` nulo) fica de fora: a regra de quem ocupa a agenda é da etapa 7 (docs/explore.md, 2.4).
 */
function ocupadosDoBarbeiro(barbeiroId: string, dia: DiaDeCalculo, ocupacoes: Ocupacao[]): Faixa[] {
  const meiaNoite = instanteDeHoraLocal(dia.data, 0, dia.fuso)
  return ocupacoes
    .filter((ocupacao) => ocupacao.barbeiroId === barbeiroId)
    .map((ocupacao) => ({ inicio: (ocupacao.inicio.getTime() - meiaNoite) / 60_000, fim: (ocupacao.fim.getTime() - meiaNoite) / 60_000 }))
    .filter((faixa) => faixa.fim > 0 && faixa.inicio < MINUTOS_DO_DIA)
}

/** Agenda do barbeiro no dia, ou `null` quando não trabalha: sem expediente no dia da semana (folga fixa) ou com folga na data. */
export function montarAgendaDoDia(barbeiro: MembroEquipeDoc, dia: DiaDeCalculo, ocupacoes: Ocupacao[]): AgendaDoDia | null {
  if (barbeiro.folgas.some((folga) => folga.data === dia.data)) return null
  const horario = barbeiro.horarios.find((candidato) => candidato.diaSemana === diaDaSemana(dia.data))
  if (!horario?.expediente) return null
  const barbeiroId = barbeiro._id.toHexString()
  return {
    barbeiroId,
    expediente: faixaDe(horario.expediente),
    almoco: horario.almoco ? faixaDe(horario.almoco) : null,
    ocupados: ocupadosDoBarbeiro(barbeiroId, dia, ocupacoes),
  }
}
