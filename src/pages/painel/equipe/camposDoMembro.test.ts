import { describe, expect, it } from 'vitest'
import type { MembroAdminDto } from '../../../../shared/contracts.ts'
import { FUNCIONAMENTO_PADRAO } from '../../../../shared/funcionamento.ts'
import { camposDoMembro, lerSenhaDigitada, paraMembroPedido, paraNovoMembroPedido } from './camposDoMembro.ts'

const membro: MembroAdminDto = {
  id: 'm1',
  nome: 'João',
  email: 'joao@casa.com',
  papel: 'MANAGER',
  ativo: true,
  atende: true,
  horarios: [
    { diaSemana: 1, expediente: { inicio: '09:00', fim: '17:00' }, almoco: { inicio: '12:00', fim: '13:00' } },
    { diaSemana: 6, expediente: { inicio: '09:00', fim: '13:00' }, almoco: null },
  ],
  folgas: [{ data: '2026-12-25', motivo: 'Natal' }],
  permissoes: { recebeAvisos: true, confirmaContato: false },
}

describe('equipe: formulário do membro', () => {
  it('ida e volta mantém horários, folgas e permissões, e dias sem horário viram folga fixa', () => {
    const pedido = paraMembroPedido(camposDoMembro(membro, FUNCIONAMENTO_PADRAO), FUNCIONAMENTO_PADRAO)
    expect(pedido.horarios).toHaveLength(7)
    expect(pedido.horarios[1]).toEqual(membro.horarios[0])
    expect(pedido.horarios[6]).toEqual(membro.horarios[1])
    expect(pedido.horarios[0]).toEqual({ diaSemana: 0, expediente: null, almoco: null })
    expect(pedido).toMatchObject({ nome: 'João', papel: 'MANAGER', folgas: membro.folgas, permissoes: { recebeAvisos: true, confirmaContato: false } })
  })

  it('membro novo herda os dias e as horas da barbearia, com almoço quando cabe', () => {
    const funcionamento = FUNCIONAMENTO_PADRAO.map((dia) => (dia.diaSemana === 6 ? { ...dia, expediente: { inicio: '08:00', fim: '12:00' } } : dia))
    const { dias } = camposDoMembro(null, funcionamento)
    expect(dias.map((dia) => dia.trabalha)).toEqual([false, true, true, true, true, true, true])
    expect(dias[1]).toMatchObject({ inicio: '09:00', fim: '19:00', almoca: true })
    expect(dias[6]).toMatchObject({ inicio: '08:00', fim: '12:00', almoca: false })
  })

  it('recusa expediente fora do horário da barbearia, com o dia e o recebido', () => {
    const base = camposDoMembro(membro, FUNCIONAMENTO_PADRAO)
    const cedo = { ...base, dias: base.dias.map((dia, i) => (i === 1 ? { ...dia, inicio: '08:00' } : dia)) }
    expect(() => paraMembroPedido(cedo, FUNCIONAMENTO_PADRAO)).toThrow(/Segunda: .*dentro do horário da barbearia \(recebido: 08:00-17:00; esperado dentro de 09:00-19:00\)/)
    const domingo = { ...base, dias: base.dias.map((dia, i) => (i === 0 ? { ...dia, trabalha: true } : dia)) }
    expect(() => paraMembroPedido(domingo, FUNCIONAMENTO_PADRAO)).toThrow(/Domingo: .*em dia que a barbearia abre/)
  })

  it('aponta o dia com expediente ou almoço inválido', () => {
    const base = camposDoMembro({ ...membro, nome: 'João' }, FUNCIONAMENTO_PADRAO)
    const invertido = { ...base, dias: base.dias.map((dia, i) => (i === 1 ? { ...dia, inicio: '18:00', fim: '09:00' } : dia)) }
    expect(() => paraMembroPedido(invertido, FUNCIONAMENTO_PADRAO)).toThrow(/Segunda: o expediente/)
    const almocoFora = { ...base, dias: base.dias.map((dia, i) => (i === 1 ? { ...dia, almocoInicio: '07:00' } : dia)) }
    expect(() => paraMembroPedido(almocoFora, FUNCIONAMENTO_PADRAO)).toThrow(/Segunda: o almoço/)
  })

  it('ignora o horário guardado de um dia desligado', () => {
    const base = camposDoMembro(null, FUNCIONAMENTO_PADRAO)
    const desligado = { ...base, nome: 'Ana', dias: base.dias.map((dia, i) => (i === 1 ? { ...dia, trabalha: false, inicio: '99:99' } : dia)) }
    expect(paraMembroPedido(desligado, FUNCIONAMENTO_PADRAO).horarios[1]).toEqual({ diaSemana: 1, expediente: null, almoco: null })
  })

  it('confere nome, folgas e, no convite, e-mail e senha', () => {
    const base = camposDoMembro(membro, FUNCIONAMENTO_PADRAO)
    expect(() => paraMembroPedido({ ...base, nome: ' ' }, FUNCIONAMENTO_PADRAO)).toThrow(/nome/)
    expect(() => paraMembroPedido({ ...base, folgas: [{ data: '', motivo: '' }] }, FUNCIONAMENTO_PADRAO)).toThrow(/Folga 1/)
    expect(() => paraMembroPedido({ ...base, folgas: [{ data: '2026-12-25', motivo: '' }, { data: '2026-12-25', motivo: '' }] }, FUNCIONAMENTO_PADRAO)).toThrow(/mais de uma vez/)
    expect(() => paraNovoMembroPedido({ ...base, email: 'x', senha: 'senha-longa-1' }, FUNCIONAMENTO_PADRAO)).toThrow(/E-mail/)
    expect(() => paraNovoMembroPedido({ ...base, senha: 'curta' }, FUNCIONAMENTO_PADRAO)).toThrow(/Senha/)
    expect(paraNovoMembroPedido({ ...base, senha: 'senha-longa-1' }, FUNCIONAMENTO_PADRAO)).toMatchObject({ email: 'joao@casa.com', senha: 'senha-longa-1' })
    expect(lerSenhaDigitada('12345678')).toBe('12345678')
  })
})
