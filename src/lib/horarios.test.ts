import { describe, expect, it } from 'vitest'
import type { BarbeiroPublicoDto, DiaDeHorariosDto } from '../../shared/contracts.ts'
import { diaDaSemana, rotuloDoDia } from './dias.ts'
import { diaFechado, proximoDiaComVaga, semanaSemVagas } from './horarios.ts'
import { linkDoWhatsapp } from './whatsapp.ts'

const expediente = { inicio: '09:00', fim: '18:00' }
const barbeiro = (id: string, dias: number[]): BarbeiroPublicoDto => ({
  id,
  nome: id,
  horarios: dias.map((diaSemana) => ({ diaSemana, expediente, almoco: null })),
})
const dia = (data: string, horas: string[]): DiaDeHorariosDto => ({ data, horarios: horas.map((hora) => ({ inicio: `${data}T${hora}`, hora, barbeiroIds: [] })) })

describe('dias', () => {
  it('descobre o dia da semana pela data (22/11/2026 é domingo)', () => {
    expect(diaDaSemana('2026-11-22')).toBe(0)
    expect(diaDaSemana('2026-11-25')).toBe(3)
  })

  it('data fora do formato lança erro com o valor recebido', () => {
    expect(() => diaDaSemana('22/11/2026')).toThrow('"22/11/2026"')
  })

  it('rotula Hoje, Amanhã e depois o dia da semana', () => {
    expect(rotuloDoDia('2026-11-21', 0)).toBe('Hoje 21/11')
    expect(rotuloDoDia('2026-11-22', 1)).toBe('Amanhã 22/11')
    expect(rotuloDoDia('2026-11-25', 4)).toBe('Qua 25/11')
  })
})

describe('diaFechado', () => {
  const equipe = [barbeiro('a', [1, 2, 3]), barbeiro('b', [4, 5])]

  it('com qualquer barbeiro, o dia só fecha se ninguém trabalha nele', () => {
    expect(diaFechado('2026-11-25', equipe, null)).toBe(false) // quarta: a trabalha
    expect(diaFechado('2026-11-22', equipe, null)).toBe(true) // domingo: ninguém
  })

  it('com barbeiro escolhido, vale a escala dele', () => {
    expect(diaFechado('2026-11-25', equipe, 'b')).toBe(true)
    expect(diaFechado('2026-11-26', equipe, 'b')).toBe(false)
  })

  it('expediente nulo (folga fixa) conta como fechado', () => {
    const folga: BarbeiroPublicoDto = { id: 'c', nome: 'c', horarios: [{ diaSemana: 3, expediente: null, almoco: null }] }
    expect(diaFechado('2026-11-25', [folga], null)).toBe(true)
  })
})

describe('vagas da semana', () => {
  const semana = [dia('2026-11-21', []), dia('2026-11-22', ['09:00']), dia('2026-11-23', []), dia('2026-11-24', ['10:00'])]

  it('acha o próximo dia com vaga depois do atual', () => {
    expect(proximoDiaComVaga(semana, 0)).toBe(1)
    expect(proximoDiaComVaga(semana, 1)).toBe(3)
    expect(proximoDiaComVaga(semana, 3)).toBeNull()
  })

  it('semanaSemVagas só é verdade quando todos os dias estão vazios', () => {
    expect(semanaSemVagas(semana)).toBe(false)
    expect(semanaSemVagas([dia('2026-11-21', [])])).toBe(true)
  })
})

describe('linkDoWhatsapp', () => {
  it('monta o link com a mensagem codificada', () => {
    expect(linkDoWhatsapp('5511999998888', 'Oi, tudo bem?')).toBe('https://wa.me/5511999998888?text=Oi%2C%20tudo%20bem%3F')
    expect(linkDoWhatsapp('5511999998888')).toBe('https://wa.me/5511999998888')
  })

  it('número vazio ou com máscara não gera link', () => {
    expect(linkDoWhatsapp('')).toBeNull()
    expect(linkDoWhatsapp('(11) 99999-8888')).toBeNull()
  })
})
