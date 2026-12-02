import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../shared/contracts.ts'
import type { MembroEquipeDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { listarHorariosLivres, type PedidoDeHorarios } from './horariosLivres.ts'
import { criarTenant } from './provisionamento.ts'

const OUTRO_TENANT = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
/** Sábado, 21/11/2026, 12:00 em São Paulo (UTC-3). */
const AGORA = new Date('2026-11-21T15:00:00Z')
const SEM_BARBEIRO: PedidoDeHorarios = { duracaoMin: 60, barbeiroId: null }

const semana = Array.from({ length: 7 }, (_, diaSemana) => ({
  diaSemana,
  expediente: { inicio: '09:00', fim: '18:00' },
  almoco: { inicio: '12:00', fim: '13:00' },
}))

function barbeiro(tenant: string, extra: Partial<MembroEquipeDoc> = {}): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant, nome: 'João', email: `${new ObjectId().toHexString()}@x.com`, papel: 'BARBER', ativo: true,
    atende: true, horarios: semana, folgas: [], permissoes: { recebeAvisos: false }, criadoEm: new Date(), ...extra,
  }
}

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const joao = barbeiro(tenant)
  repositorios.equipe.itens.push(joao)
  const configuracao = await repositorios.configuracoes.buscar(tenant)
  if (!configuracao) throw new Error('configuração ausente')
  configuracao.grade = 60
  return { repositorios, tenant, joao, configuracao }
}

function agendar(repositorios: FakeRepositorios, tenant: string, barbeiroId: ObjectId, inicioUtc: string, fimUtc: string, status: StatusAgendamento = 'CONFIRMED'): void {
  const bloco = { pessoa: 'Eu', barbeiroId, inicio: new Date(inicioUtc), fim: new Date(fimUtc), servicos: [] }
  repositorios.agenda.itens.push({ _id: new ObjectId(), tenant, codigo: 'TESTE1', clienteId: 'cliente', status, blocos: [bloco], duracaoMin: 60, preco: 0, criadoEm: new Date() })
}

const horasDoDia = (dia: { horarios: { hora: string }[] } | undefined): string[] => dia?.horarios.map((horario) => horario.hora) ?? []

describe('listarHorariosLivres', () => {
  it.each([1, 3, 14])('devolve %i dia(s) quando a barbearia configura diasParaAgendar', async (dias) => {
    const { repositorios, tenant, configuracao } = await cenario()
    configuracao.diasParaAgendar = dias
    const resposta = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(resposta.dias).toHaveLength(dias)
    expect(resposta.dias[0]?.data).toBe('2026-11-21')
  })

  it('devolve Hoje e os 6 dias seguintes, com a data no fuso da barbearia', async () => {
    const { repositorios, tenant } = await cenario()
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias.map((dia) => dia.data)).toEqual(['2026-11-21', '2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'])
  })

  it('hoje corta os horários que já passaram; os outros dias vêm inteiros', async () => {
    const { repositorios, tenant } = await cenario()
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(horasDoDia(dias[0])).toEqual(['13:00', '14:00', '15:00', '16:00', '17:00'])
    expect(horasDoDia(dias[1])).toEqual(['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'])
  })

  it('entrega o início em ISO UTC e a hora local', async () => {
    const { repositorios, tenant } = await cenario()
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias[1]?.horarios[0]).toMatchObject({ hora: '09:00', inicio: '2026-11-22T12:00:00.000Z' })
  })

  it('tira o horário já agendado, lendo o instante UTC no fuso local', async () => {
    const { repositorios, tenant, joao } = await cenario()
    agendar(repositorios, tenant, joao._id, '2026-11-22T13:00:00Z', '2026-11-22T14:00:00Z')
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(horasDoDia(dias[1])).not.toContain('10:00')
    expect(horasDoDia(dias[1])).toContain('09:00')
  })

  it('agendamento cancelado não ocupa a agenda; aguardando aprovação ocupa', async () => {
    const { repositorios, tenant, joao } = await cenario()
    agendar(repositorios, tenant, joao._id, '2026-11-22T13:00:00Z', '2026-11-22T14:00:00Z', 'CANCELLED')
    agendar(repositorios, tenant, joao._id, '2026-11-22T14:00:00Z', '2026-11-22T15:00:00Z', 'PENDING_APPROVAL')
    const horas = horasDoDia((await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)).dias[1])
    expect(horas).toContain('10:00')
    expect(horas).not.toContain('11:00')
  })

  it('ignora agendamento de outro tenant', async () => {
    const { repositorios, tenant, joao } = await cenario()
    agendar(repositorios, OUTRO_TENANT, joao._id, '2026-11-22T13:00:00Z', '2026-11-22T14:00:00Z')
    expect(horasDoDia((await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)).dias[1])).toContain('10:00')
  })

  it('folga na data e folga fixa deixam o dia vazio', async () => {
    const { repositorios, tenant, joao } = await cenario()
    joao.folgas = [{ data: '2026-11-23', motivo: 'Médico' }]
    joao.horarios = semana.map((dia) => (dia.diaSemana === 2 ? { ...dia, expediente: null, almoco: null } : dia))
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias[2]?.horarios).toEqual([])
    expect(dias[3]?.horarios).toEqual([])
  })

  it('não oferece horário de barbeiro inativo ou que não atende', async () => {
    const { repositorios, tenant } = await cenario()
    repositorios.equipe.itens.splice(0, 1, barbeiro(tenant, { ativo: false }), barbeiro(tenant, { atende: false }))
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias.every((dia) => dia.horarios.length === 0)).toBe(true)
  })

  it('usa a grade e o intervalo da configuração', async () => {
    const { repositorios, tenant, joao, configuracao } = await cenario()
    configuracao.grade = 15
    configuracao.intervaloAtendimentoMin = 15
    agendar(repositorios, tenant, joao._id, '2026-11-22T12:00:00Z', '2026-11-22T12:50:00Z')
    const { dias } = await listarHorariosLivres(tenant, { duracaoMin: 30, barbeiroId: null }, AGORA, repositorios)
    expect(horasDoDia(dias[1]).slice(0, 2)).toEqual(['10:15', '10:30'])
  })

  it('com ultrapassar a grade, o atendimento longo não bloqueia o horário seguinte', async () => {
    const { repositorios, tenant, joao, configuracao } = await cenario()
    configuracao.grade = 60
    configuracao.ultrapassaGrade = true
    agendar(repositorios, tenant, joao._id, '2026-11-22T12:00:00Z', '2026-11-22T13:30:00Z')
    const { dias } = await listarHorariosLivres(tenant, { duracaoMin: 90, barbeiroId: null }, AGORA, repositorios)
    expect(horasDoDia(dias[1]).slice(0, 2)).toEqual(['10:00', '11:00'])
  })

  it('modo Sequência libera só a janela a partir da abertura em dia vazio', async () => {
    const { repositorios, tenant, configuracao } = await cenario()
    configuracao.modoAgenda = 'SEQUENTIAL'
    configuracao.janelaSequencia = 2
    expect(horasDoDia((await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)).dias[1])).toEqual(['09:00', '10:00'])
  })
})

describe('escolha do barbeiro', () => {
  it('com a escolha ligada, devolve quem está livre em cada horário', async () => {
    const { repositorios, tenant, joao } = await cenario()
    const pedro = barbeiro(tenant)
    repositorios.equipe.itens.push(pedro)
    agendar(repositorios, tenant, joao._id, '2026-11-22T12:00:00Z', '2026-11-22T13:00:00Z')
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias[1]?.horarios[0]?.barbeiroIds).toEqual([pedro._id.toHexString()])
    expect(dias[1]?.horarios[1]?.barbeiroIds).toHaveLength(2)
  })

  it('filtra pelo barbeiro pedido', async () => {
    const { repositorios, tenant, joao } = await cenario()
    repositorios.equipe.itens.push(barbeiro(tenant))
    agendar(repositorios, tenant, joao._id, '2026-11-22T12:00:00Z', '2026-11-22T13:00:00Z')
    const pedido = { duracaoMin: 60, barbeiroId: joao._id.toHexString() }
    const { dias } = await listarHorariosLivres(tenant, pedido, AGORA, repositorios)
    expect(horasDoDia(dias[1])).not.toContain('09:00')
  })

  it('barbeiro desconhecido é 404', async () => {
    const { repositorios, tenant } = await cenario()
    const pedido = { duracaoMin: 60, barbeiroId: new ObjectId().toHexString() }
    await expect(listarHorariosLivres(tenant, pedido, AGORA, repositorios)).rejects.toMatchObject({ status: 404, codigo: 'BARBEIRO_NAO_ENCONTRADO' })
  })

  it('com a escolha desligada, não aceita barbeiro e não revela os ids', async () => {
    const { repositorios, tenant, joao, configuracao } = await cenario()
    configuracao.clienteEscolheBarbeiro = false
    const pedido = { duracaoMin: 60, barbeiroId: joao._id.toHexString() }
    await expect(listarHorariosLivres(tenant, pedido, AGORA, repositorios)).rejects.toMatchObject({ status: 400, codigo: 'BARBEIRO_NAO_ESCOLHIVEL' })
    const { dias } = await listarHorariosLivres(tenant, SEM_BARBEIRO, AGORA, repositorios)
    expect(dias[1]?.horarios.every((horario) => horario.barbeiroIds.length === 0)).toBe(true)
  })
})

describe('erros', () => {
  it('barbearia sem configuração é 404', async () => {
    await expect(listarHorariosLivres(OUTRO_TENANT, SEM_BARBEIRO, AGORA, new FakeRepositorios())).rejects.toMatchObject({ status: 404 })
  })
})
