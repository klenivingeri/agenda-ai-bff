import { describe, expect, it } from 'vitest'
import { agruparPorMesDoInstante } from './historicoPorMes.ts'

const FUSO = 'America/Sao_Paulo'
const item = (inicio: string) => ({ inicio })

describe('agruparPorMesDoInstante', () => {
  it('agrupa por mês mantendo a ordem: meses e itens do mais recente para o mais antigo', () => {
    const meses = agruparPorMesDoInstante([item('2026-11-23T13:00:00Z'), item('2026-11-02T13:00:00Z'), item('2026-10-30T13:00:00Z')], FUSO)
    expect(meses.map((mes) => [mes.chave, mes.rotulo, mes.itens.length])).toEqual([['2026-11', 'novembro de 2026', 2], ['2026-10', 'outubro de 2026', 1]])
    expect(meses[0]?.itens.map((i) => i.inicio)).toEqual(['2026-11-23T13:00:00Z', '2026-11-02T13:00:00Z'])
  })

  it('usa o mês do fuso da barbearia, não o do instante em UTC', () => {
    const [mes] = agruparPorMesDoInstante([item('2026-12-01T01:30:00Z')], FUSO)
    expect(mes?.chave).toBe('2026-11')
  })

  it('lista vazia dá nenhum mês e meses de anos diferentes ficam separados', () => {
    expect(agruparPorMesDoInstante([], FUSO)).toEqual([])
    expect(agruparPorMesDoInstante([item('2026-01-10T15:00:00Z'), item('2025-01-10T15:00:00Z')], FUSO).map((mes) => mes.rotulo)).toEqual(['janeiro de 2026', 'janeiro de 2025'])
  })
})
