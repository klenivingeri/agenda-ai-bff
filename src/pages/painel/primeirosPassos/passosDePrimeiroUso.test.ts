import { describe, expect, it } from 'vitest'
import type { ConfiguracaoAdminDto, MembroAdminDto } from '../../../../shared/contracts.ts'
import { passosDePrimeiroUso, type DadosDoChecklist } from './passosDePrimeiroUso.ts'

const configuracao = { whatsappBarbearia: '' } as ConfiguracaoAdminDto

const barbeiro = (extra: Partial<MembroAdminDto> = {}): MembroAdminDto => ({
  id: 'm1',
  nome: 'João',
  email: 'j@c.com',
  papel: 'BARBER',
  ativo: true,
  atende: true,
  horarios: [{ diaSemana: 1, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }],
  folgas: [],
  permissoes: { recebeAvisos: false, confirmaContato: false },
  ...extra,
})

const vazio: DadosDoChecklist = { catalogo: { categorias: [], servicos: [] }, equipe: [], configuracao }

const feitos = (dados: DadosDoChecklist): string[] => passosDePrimeiroUso(dados).filter((passo) => passo.feito).map((passo) => passo.id)

describe('checklist de primeiros passos', () => {
  it('barbearia nova tem os quatro passos por fazer', () => {
    expect(passosDePrimeiroUso(vazio)).toHaveLength(4)
    expect(feitos(vazio)).toEqual([])
  })

  it('serviço só conta com ele e a categoria ativos', () => {
    const categoria = { id: 'c1', nome: 'Cabelo', ordem: 0, subcategorias: [], ativa: true }
    const servico = { id: 's1', categoriaId: 'c1', ativo: true } as unknown as DadosDoChecklist['catalogo']['servicos'][number]
    expect(feitos({ ...vazio, catalogo: { categorias: [categoria], servicos: [servico] } })).toEqual(['servicos'])
    expect(feitos({ ...vazio, catalogo: { categorias: [{ ...categoria, ativa: false }], servicos: [servico] } })).toEqual([])
    expect(feitos({ ...vazio, catalogo: { categorias: [categoria], servicos: [{ ...servico, ativo: false }] } })).toEqual([])
  })

  it('barbeiro e horário só contam para quem está ativo e atende', () => {
    expect(feitos({ ...vazio, equipe: [barbeiro()] })).toEqual(['barbeiros', 'horarios'])
    expect(feitos({ ...vazio, equipe: [barbeiro({ horarios: [] })] })).toEqual(['barbeiros'])
    expect(feitos({ ...vazio, equipe: [barbeiro({ atende: false }), barbeiro({ ativo: false })] })).toEqual([])
  })

  it('WhatsApp conta quando informado', () => {
    expect(feitos({ ...vazio, configuracao: { ...configuracao, whatsappBarbearia: '5511999998888' } })).toEqual(['whatsapp'])
  })
})
