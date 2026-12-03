import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { AgendamentoDaEquipePedidoDto } from '../../../../shared/contracts.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../../models/documentos.ts'
import { FakeRepositorios } from '../../repositories/fakes.ts'
import { decifrar } from '../cifra.ts'
import { criarAdmin, criarTenant } from '../provisionamento.ts'
import type { DependenciasDaReserva } from './criarAgendamento.ts'
import { criarAgendamentosDaEquipe } from './criarAgendamentosDaEquipe.ts'

const CHAVE = 'ab'.repeat(32)
const AGORA = new Date('2026-11-21T15:00:00Z')
/** Dia 3 do mês seguinte, uma quinta, 22:00 em São Paulo (UTC-3): bem além do prazo do site e fora do expediente de 09:00 às 18:00. */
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
  const dono = repositorios.equipe.itens[0]
  if (!dono) throw new Error('admin ausente')
  const joao = barbeiro(tenant, 'João')
  const pedro = barbeiro(tenant, 'Pedro')
  repositorios.equipe.itens.push(joao, pedro)
  const cabelo = servico(tenant, 'Cabelo', 40, 30)
  repositorios.catalogo.servicos.push(cabelo)
  let sorteio = 0
  const dependencias: DependenciasDaReserva = { repositorios, chaveDeDados: CHAVE, agora: AGORA, sortearCodigo: () => `EQP${(sorteio += 1).toString().padStart(3, '0')}` }
  return { repositorios, tenant, dono, joao, pedro, cabelo, dependencias }
}

type Cenario = Awaited<ReturnType<typeof cenario>>

function pessoa(cenarioAtual: Cenario, extra: Partial<AgendamentoDaEquipePedidoDto> = {}): AgendamentoDaEquipePedidoDto {
  return {
    nome: 'Padrinho', telefone: '', data: DIA, hora: '22:00', barbeiroId: cenarioAtual.joao._id.toHexString(),
    itens: [{ servicoId: cenarioAtual.cabelo._id.toHexString(), respostas: {} }], ...extra,
  }
}

describe('criarAgendamentosDaEquipe', () => {
  it('agenda fora do prazo e do expediente, já confirmado, e guarda o cliente sem telefone', async () => {
    const c = await cenario()
    const { codigos } = await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c)] }, c.dependencias)
    expect(codigos).toEqual(['EQP001'])
    const criado = await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'EQP001')
    expect(criado).toMatchObject({ status: 'CONFIRMED', duracaoMin: 30, preco: 40 })
    expect(criado?.blocos[0]?.inicio.toISOString()).toBe('2026-12-04T01:00:00.000Z')
    expect(criado?.blocos[0]?.barbeiroId?.equals(c.joao._id)).toBe(true)
    const cliente = await c.repositorios.clientes.buscarPorClienteId(c.tenant, criado?.clienteId ?? '')
    expect(cliente).toMatchObject({ nome: 'Padrinho' })
    expect(decifrar(cliente?.telefoneCifrado ?? '', CHAVE)).toBe('')
  })

  it('cria um agendamento por pessoa, em barbeiros diferentes no mesmo horário', async () => {
    const c = await cenario()
    const { codigos } = await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, { nome: 'Ana' }), pessoa(c, { nome: 'Bia', barbeiroId: c.pedro._id.toHexString(), telefone: '5511999998888' })] }, c.dependencias)
    expect(codigos).toHaveLength(2)
    expect(c.repositorios.agenda.itens).toHaveLength(2)
  })

  it('recusa duas pessoas do mesmo pedido no mesmo barbeiro e horário, sem gravar nenhuma', async () => {
    const c = await cenario()
    const pedido = { agendamentos: [pessoa(c, { nome: 'Ana' }), pessoa(c, { nome: 'Bia', hora: '22:15' })] }
    await expect(criarAgendamentosDaEquipe(c.dono, pedido, c.dependencias)).rejects.toMatchObject({ status: 409, codigo: 'HORARIO_INDISPONIVEL' })
    expect(c.repositorios.agenda.itens).toHaveLength(0)
  })

  it('recusa horário em que o barbeiro já tem agendamento', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c)] }, c.dependencias)
    await expect(criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, { nome: 'Outro' })] }, c.dependencias)).rejects.toMatchObject({ status: 409, codigo: 'HORARIO_INDISPONIVEL' })
  })

  it('aceita o mesmo barbeiro em horários que não se tocam', async () => {
    const c = await cenario()
    const { codigos } = await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c), pessoa(c, { nome: 'Bia', hora: '22:30' })] }, c.dependencias)
    expect(codigos).toHaveLength(2)
  })

  it('agenda para o cliente escolhido na lista sem criar outro cadastro', async () => {
    const c = await cenario()
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, { nome: 'Felipe' })] }, c.dependencias)
    const [cadastrado] = await c.repositorios.clientes.listar(c.tenant)
    const pedido = { agendamentos: [pessoa(c, { nome: 'Felipe', hora: '22:30', clienteId: cadastrado?.clienteId })] }
    await criarAgendamentosDaEquipe(c.dono, pedido, c.dependencias)
    expect(await c.repositorios.clientes.listar(c.tenant)).toHaveLength(1)
    expect(c.repositorios.agenda.itens.map((item) => item.clienteId)).toEqual([cadastrado?.clienteId, cadastrado?.clienteId])
  })

  it('digitar de novo o nome e o telefone de quem já é cliente reaproveita o cadastro; sem telefone, cria outro', async () => {
    const c = await cenario()
    const felipe = { nome: 'Felipe', telefone: '5511999998888' }
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, felipe)] }, c.dependencias)
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, { ...felipe, nome: 'felipe', hora: '22:30' })] }, c.dependencias)
    expect(await c.repositorios.clientes.listar(c.tenant)).toHaveLength(1)
    await criarAgendamentosDaEquipe(c.dono, { agendamentos: [pessoa(c, { nome: 'Felipe', hora: '23:00' })] }, c.dependencias)
    expect(await c.repositorios.clientes.listar(c.tenant)).toHaveLength(2)
  })

  it('recusa barbeiro que não atende nesta barbearia', async () => {
    const c = await cenario()
    const pedido = { agendamentos: [pessoa(c, { barbeiroId: new ObjectId().toHexString() })] }
    await expect(criarAgendamentosDaEquipe(c.dono, pedido, c.dependencias)).rejects.toMatchObject({ status: 404, codigo: 'BARBEIRO_NAO_ENCONTRADO' })
  })

  it('recusa serviço fora do catálogo ativo', async () => {
    const c = await cenario()
    const pedido = { agendamentos: [pessoa(c, { itens: [{ servicoId: new ObjectId().toHexString(), respostas: {} }] })] }
    await expect(criarAgendamentosDaEquipe(c.dono, pedido, c.dependencias)).rejects.toMatchObject({ status: 409, codigo: 'SERVICO_INDISPONIVEL' })
  })
})
