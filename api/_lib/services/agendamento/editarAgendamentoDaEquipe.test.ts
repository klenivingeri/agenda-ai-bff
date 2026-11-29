import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendamentoDaEquipePedidoDto, EdicaoDeAgendamentoPedidoDto } from '../../../../shared/contracts.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../../models/documentos.ts'
import { FakeRepositorios } from '../../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../provisionamento.ts'
import type { DependenciasDaReserva } from './criarAgendamento.ts'
import { criarAgendamentosDaEquipe } from './criarAgendamentosDaEquipe.ts'
import { editarAgendamentoDaEquipe } from './editarAgendamentoDaEquipe.ts'

const AGORA = new Date('2026-11-21T15:00:00Z')
const DIA = '2026-12-03'
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

function barbeiro(tenant: string, nome: string): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant, nome, email: `${nome}@x.com`, papel: 'BARBER', ativo: true, atende: true,
    horarios: semana, folgas: [], permissoes: { recebeAvisos: false }, criadoEm: new Date(),
  }
}

function servico(tenant: string, nome: string, preco: number, duracaoBaseMin: number): ServicoDoc {
  return { _id: new ObjectId(), tenant, categoriaId: new ObjectId(), subcategoria: null, nome, descricao: '', preco, duracaoBaseMin, ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [] }
}

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const dono = repositorios.equipe.itens[0]!
  const joao = barbeiro(tenant, 'João')
  const pedro = barbeiro(tenant, 'Pedro')
  repositorios.equipe.itens.push(joao, pedro)
  const cabelo = servico(tenant, 'Cabelo', 40, 30)
  const barba = servico(tenant, 'Barba', 25, 20)
  repositorios.catalogo.servicos.push(cabelo, barba)
  let sorteio = 0
  const dependencias: DependenciasDaReserva = { repositorios, chaveDeDados: 'ab'.repeat(32), agora: AGORA, sortearCodigo: () => `EQP${(sorteio += 1).toString().padStart(3, '0')}` }
  return { repositorios, tenant, dono, joao, pedro, cabelo, barba, dependencias }
}

type Cenario = Awaited<ReturnType<typeof cenario>>

const itens = (...servicos: ServicoDoc[]) => servicos.map((s) => ({ servicoId: s._id.toHexString(), respostas: {} }))

function pedidoCriar(c: Cenario, extra: Partial<AgendamentoDaEquipePedidoDto> = {}): AgendamentoDaEquipePedidoDto {
  return { nome: 'Padrinho', telefone: '', data: DIA, hora: '10:00', barbeiroId: c.joao._id.toHexString(), itens: itens(c.cabelo), ...extra }
}

function edicao(c: Cenario, extra: Partial<EdicaoDeAgendamentoPedidoDto> = {}): EdicaoDeAgendamentoPedidoDto {
  return { data: DIA, hora: '11:00', barbeiroId: c.joao._id.toHexString(), itens: itens(c.cabelo, c.barba), ...extra }
}

describe('editarAgendamentoDaEquipe', () => {
  it('troca horário, barbeiro e serviços recalculando duração e preço, e mantém código, cliente e status', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pedidoCriar(c)] }, c.dependencias)
    const antes = await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'EQP001')
    await editarAgendamentoDaEquipe(c.dono, 'EQP001', edicao(c, { barbeiroId: c.pedro._id.toHexString() }), c.dependencias)
    const depois = await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'EQP001')
    expect(depois).toMatchObject({ status: 'CONFIRMED', clienteId: antes?.clienteId, duracaoMin: 50, preco: 65 })
    expect(depois?.blocos[0]).toMatchObject({ pessoa: 'Padrinho' })
    expect(depois?.blocos[0]?.inicio.toISOString()).toBe('2026-12-03T14:00:00.000Z')
    expect(depois?.blocos[0]?.barbeiroId?.equals(c.pedro._id)).toBe(true)
  })

  it('o próprio agendamento não conta como conflito (mexer só nos serviços no mesmo horário)', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pedidoCriar(c)] }, c.dependencias)
    await editarAgendamentoDaEquipe(c.dono, 'EQP001', edicao(c, { hora: '10:00' }), c.dependencias)
    expect((await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'EQP001'))?.duracaoMin).toBe(50)
  })

  it('recusa horário em que o barbeiro já tem outro agendamento e não altera o original', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pedidoCriar(c), pedidoCriar(c, { nome: 'Outro', hora: '12:00' })] }, c.dependencias)
    await expect(editarAgendamentoDaEquipe(c.dono, 'EQP001', edicao(c, { hora: '12:00' }), c.dependencias)).rejects.toMatchObject({ codigo: 'HORARIO_INDISPONIVEL' })
    expect((await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'EQP001'))?.blocos[0]?.inicio.toISOString()).toBe('2026-12-03T13:00:00.000Z')
  })

  it('recusa agendamento inexistente e o que já não ocupa a agenda', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pedidoCriar(c)] }, c.dependencias)
    await expect(editarAgendamentoDaEquipe(c.dono, 'NAOEXI', edicao(c), c.dependencias)).rejects.toMatchObject({ codigo: 'AGENDAMENTO_NAO_ENCONTRADO' })
    c.repositorios.agenda.itens[0]!.status = 'CANCELLED'
    await expect(editarAgendamentoDaEquipe(c.dono, 'EQP001', edicao(c), c.dependencias)).rejects.toMatchObject({ codigo: 'AGENDAMENTO_NAO_EDITAVEL' })
  })
})
