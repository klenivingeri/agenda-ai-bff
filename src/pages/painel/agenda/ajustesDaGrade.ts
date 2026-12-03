import type { StorageService } from '@/services/storageService.ts'

export const CHAVE_AJUSTES_DA_GRADE = 'painel:agenda:ajustes'

/** O que a grade do dia desenha além dos agendamentos; tudo ligado até a pessoa desligar. */
export interface AjustesDaGrade {
  /** Risco e bolinha do minuto atual. */
  linhaDoTempo: boolean
  /** Os minutos 15, 30 e 45 entre uma hora e outra. */
  regua: boolean
  /** O botão que bloqueia o horário, no canto de cada hora. */
  bloqueador: boolean
}

export const AJUSTES_PADRAO: AjustesDaGrade = { linhaDoTempo: true, regua: true, bloqueador: true }

/** Ajustes lembrados neste aparelho; campo ausente ou valor inválido volta ao padrão. */
export function lerAjustes(storage: StorageService): AjustesDaGrade {
  try {
    const salvo: unknown = JSON.parse(storage.ler(CHAVE_AJUSTES_DA_GRADE) ?? '{}')
    const objeto = (typeof salvo === 'object' && salvo !== null ? salvo : {}) as Record<string, unknown>
    const ligado = (campo: keyof AjustesDaGrade) => (typeof objeto[campo] === 'boolean' ? objeto[campo] : AJUSTES_PADRAO[campo])
    return { linhaDoTempo: ligado('linhaDoTempo') as boolean, regua: ligado('regua') as boolean, bloqueador: ligado('bloqueador') as boolean }
  } catch {
    return AJUSTES_PADRAO
  }
}

export function salvarAjustes(ajustes: AjustesDaGrade, storage: StorageService): void {
  storage.gravar(CHAVE_AJUSTES_DA_GRADE, JSON.stringify(ajustes))
}
