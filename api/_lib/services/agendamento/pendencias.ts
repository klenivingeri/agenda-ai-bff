import { recebeAvisosDeAgendamento } from '../../../../shared/permissoes.ts'
import type { MembroEquipeDoc } from '../../models/documentos.ts'
import { dataLocalDe } from '../disponibilidade/tempoLocal.ts'

/** Quem recebe o aviso de pendências e os pushes de agendamento novo (regra em `shared/permissoes.ts`). */
export function recebeAvisos(membro: MembroEquipeDoc): boolean {
  return recebeAvisosDeAgendamento(membro.papel, membro.permissoes.recebeAvisos)
}

/** Dias ("AAAA-MM-DD" no fuso da barbearia, sem repetir, em ordem) em que começa alguma pendência: dão as bolinhas das abas Semana e Mês. `inicios` são os de `listarInicioDasPendencias`. */
export function diasDasPendencias(inicios: readonly Date[], fuso: string): string[] {
  return [...new Set(inicios.map((inicio) => dataLocalDe(inicio.getTime(), fuso)))].sort()
}
