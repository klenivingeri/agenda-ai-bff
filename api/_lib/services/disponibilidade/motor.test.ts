import { describe, expect, it } from 'vitest'
import { calcularHorariosDoDia, calcularInicios } from './motor.ts'
import { horaEmMinutos } from './tempoLocal.ts'
import type { AgendaDoDia, Faixa, RegrasDeHorario } from './tipos.ts'

const h = horaEmMinutos
const horas = (inicios: number[]): string[] => inicios.map((inicio) => `${String(Math.floor(inicio / 60)).padStart(2, '0')}:${String(inicio % 60).padStart(2, '0')}`)
const faixa = (inicio: string, fim: string): Faixa => ({ inicio: h(inicio), fim: h(fim) })

const REGRAS: RegrasDeHorario = { grade: 15, ultrapassaGrade: false, intervaloMin: 0, modo: 'FREE', janelaHoras: 3 }

function agenda(extra: Partial<AgendaDoDia> = {}): AgendaDoDia {
  return { barbeiroId: 'a', expediente: faixa('09:00', '18:00'), almoco: null, ocupados: [], ...extra }
}

function inicios(agendaDoDia: AgendaDoDia, duracao: number, regras: Partial<RegrasDeHorario> = {}): string[] {
  return horas(calcularInicios(agendaDoDia, duracao, { ...REGRAS, ...regras }))
}

describe('grade', () => {
  it('oferece a grade inteira em dia vazio e o último início termina no fechamento', () => {
    const lista = inicios(agenda(), 60)
    expect(lista[0]).toBe('09:00')
    expect(lista.at(-1)).toBe('17:00')
    expect(lista).toHaveLength(33)
  })

  it('exemplo do documento: 9:00 + 50 min + intervalo 15 libera 10:15 na grade de 15', () => {
    const ocupado = agenda({ ocupados: [faixa('09:00', '09:50')] })
    expect(inicios(ocupado, 30, { intervaloMin: 15 })[0]).toBe('10:15')
  })

  it('com intervalo 0 o próximo é 10:00 (primeiro múltiplo da grade >= 9:50)', () => {
    const ocupado = agenda({ ocupados: [faixa('09:00', '09:50')] })
    expect(inicios(ocupado, 30)[0]).toBe('10:00')
  })

  it('conta a grade da abertura do barbeiro, não do relógio (45 min, abertura 9:00)', () => {
    expect(inicios(agenda(), 30, { grade: 45 }).slice(0, 3)).toEqual(['09:00', '09:45', '10:30'])
  })

  it('conta a grade da abertura mesmo quando ela não é redonda', () => {
    expect(inicios(agenda({ expediente: faixa('09:10', '12:00') }), 60, { grade: 30 }).slice(0, 2)).toEqual(['09:10', '09:40'])
  })

  it('o intervalo também precisa caber antes do próximo atendimento', () => {
    const ocupado = agenda({ ocupados: [faixa('11:00', '12:00')] })
    expect(inicios(ocupado, 60, { intervaloMin: 15, grade: 30 })).toContain('09:30')
    expect(inicios(ocupado, 60, { intervaloMin: 15, grade: 30 })).not.toContain('10:00')
  })

  it('só o serviço precisa caber no expediente, não o intervalo depois dele', () => {
    expect(inicios(agenda(), 60, { intervaloMin: 30 }).at(-1)).toBe('17:00')
  })
})

describe('almoço e expediente', () => {
  it('não oferece início que atravessa o almoço', () => {
    const comAlmoco = agenda({ almoco: faixa('12:00', '13:00') })
    expect(inicios(comAlmoco, 60, { grade: 60 })).toEqual(['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'])
  })

  it('serviço que termina exatamente na hora do almoço cabe', () => {
    const comAlmoco = agenda({ almoco: faixa('12:00', '13:00') })
    const lista = inicios(comAlmoco, 90, { grade: 30 })
    expect(lista).toContain('10:30')
    expect(lista).not.toContain('11:00')
  })

  it('serviço maior que o expediente não tem horário', () => {
    expect(inicios(agenda({ expediente: faixa('09:00', '10:00') }), 90)).toEqual([])
  })
})

describe('ultrapassar a grade', () => {
  const ultrapassa: Partial<RegrasDeHorario> = { ultrapassaGrade: true, grade: 60 }
  const dia = agenda({ expediente: faixa('08:00', '12:00') })

  it('exemplo do pedido: 8h com 1h30 não compromete o horário das 9h', () => {
    const ocupado = { ...dia, ocupados: [faixa('08:00', '09:30')] }
    expect(inicios(ocupado, 90, ultrapassa)).toEqual(['09:00', '10:00', '11:00'])
  })

  it('o intervalo não se aplica: com 15 min o horário das 9h continua livre', () => {
    const ocupado = { ...dia, ocupados: [faixa('08:00', '09:30')] }
    expect(inicios(ocupado, 90, { ...ultrapassa, intervaloMin: 15 })).toEqual(['09:00', '10:00', '11:00'])
  })

  it('desligado, o mesmo atendimento bloqueia as 9h', () => {
    const ocupado = { ...dia, ocupados: [faixa('08:00', '09:30')] }
    expect(inicios(ocupado, 90, { grade: 60 })).toEqual(['10:00'])
  })

  it('o serviço novo longo também não toca o horário seguinte já marcado', () => {
    const ocupado = { ...dia, ocupados: [faixa('09:00', '10:00')] }
    expect(inicios(ocupado, 150, ultrapassa)).toEqual(['08:00', '10:00', '11:00'])
  })

  it('o fechamento vale para o horário em que o serviço começa', () => {
    expect(inicios(dia, 180, ultrapassa).at(-1)).toBe('11:00')
  })
})

describe('modo Sequência', () => {
  const sequencia: Partial<RegrasDeHorario> = { modo: 'SEQUENTIAL', janelaHoras: 3, grade: 60 }
  const dia = agenda({ expediente: faixa('08:00', '18:00') })

  it('dia sem atendimento libera só a janela inicial a partir da abertura', () => {
    expect(inicios(dia, 60, sequencia)).toEqual(['08:00', '09:00', '10:00'])
  })

  it('hoje, sem atendimento, a janela conta a partir de agora e não das horas que já passaram', () => {
    const horarios = calcularHorariosDoDia([dia], 60, { ...REGRAS, ...sequencia }, h('08:30'))
    expect(horas(horarios.map((horario) => horario.inicio))).toEqual(['09:00', '10:00', '11:00'])
  })

  it('atendimento às 8:00 libera 9:00, 10:00 e 11:00', () => {
    expect(inicios({ ...dia, ocupados: [faixa('08:00', '09:00')] }, 60, sequencia)).toEqual(['09:00', '10:00', '11:00'])
  })

  it('a hora livre antes do atendimento conta: livre 8h, marcado 9h e livres 10h e 11h', () => {
    expect(inicios({ ...dia, ocupados: [faixa('09:00', '10:00')] }, 60, sequencia)).toEqual(['08:00', '10:00', '11:00'])
  })

  it('o almoço não gasta a janela: a hora que cairia nele vai para depois', () => {
    const comAlmoco = { ...dia, almoco: faixa('11:00', '13:00'), ocupados: [faixa('09:00', '10:00')] }
    expect(inicios(comAlmoco, 60, sequencia)).toEqual(['08:00', '10:00', '13:00'])
  })

  it('os buracos se preenchem primeiro: com 3h livres antes, nada aparece depois', () => {
    const ocupados = [faixa('09:00', '10:00'), faixa('14:00', '15:00')]
    expect(inicios({ ...dia, ocupados }, 60, sequencia)).toEqual(['08:00', '10:00', '11:00'])
  })

  it('o fechamento corta a janela', () => {
    const tarde = agenda({ expediente: faixa('08:00', '16:00'), ocupados: [faixa('08:00', '15:00')] })
    expect(inicios(tarde, 60, sequencia)).toContain('15:00')
    expect(inicios(tarde, 60, sequencia)).not.toContain('16:00')
  })

  it('o intervalo entra no término antes de contar a janela', () => {
    const ocupado = { ...dia, ocupados: [faixa('08:00', '09:00')] }
    expect(inicios(ocupado, 60, { ...sequencia, grade: 30, intervaloMin: 30 }).at(-1)).toBe('12:00')
  })

  it('com ultrapassar, o término é o do slot da grade: 8h com 1h30 abre a janela às 9h', () => {
    const ocupado = { ...dia, ocupados: [faixa('08:00', '09:30')] }
    expect(inicios(ocupado, 90, { ...sequencia, ultrapassaGrade: true })).toEqual(['09:00', '10:00', '11:00'])
  })
})

describe('vários barbeiros', () => {
  const regras = { ...REGRAS, grade: 60 }
  const cedo = agenda({ barbeiroId: 'a', expediente: faixa('08:00', '12:00') })
  const tarde = agenda({ barbeiroId: 'b', expediente: faixa('09:00', '12:00') })

  it('soma a capacidade: às 8h só um barbeiro, a partir das 9h os dois', () => {
    const horarios = calcularHorariosDoDia([cedo, tarde], 60, regras, -Infinity)
    expect(horarios.map((horario) => horario.barbeiroIds)).toEqual([['a'], ['a', 'b'], ['a', 'b'], ['a', 'b']])
  })

  it('o horário aparece se algum barbeiro o tem, com quem tem', () => {
    const ocupadoA = { ...cedo, ocupados: [faixa('09:00', '10:00')] }
    const horario = calcularHorariosDoDia([ocupadoA, tarde], 60, regras, -Infinity).find((item) => item.inicio === h('09:00'))
    expect(horario?.barbeiroIds).toEqual(['b'])
  })

  it('corta o que já passou (hoje) e mantém a ordem', () => {
    const horarios = calcularHorariosDoDia([cedo, tarde], 60, regras, h('09:30'))
    expect(horas(horarios.map((horario) => horario.inicio))).toEqual(['10:00', '11:00'])
  })

  it('sem barbeiro em expediente não há horário', () => {
    expect(calcularHorariosDoDia([], 60, regras, -Infinity)).toEqual([])
  })
})
