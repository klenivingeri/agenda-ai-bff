import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { MembroEquipeDoc } from '../../models/documentos.ts'
import { FakeRepositorios } from '../../repositories/fakes.ts'
import { criarAdmin, criarTenant } from '../provisionamento.ts'
import { acoesDisponiveis } from './maquinaDeStatus.ts'
import { bloquearHorario, desbloquearHorario } from './bloqueioDeHorario.ts'
import type { DependenciasDaReserva } from './criarAgendamento.ts'

const AGORA = new Date('2026-11-21T15:00:00Z')
const DIA = '2026-12-03'
const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

function barbeiro(tenant: string, nome: string): MembroEquipeDoc {
  return { _id: new ObjectId(), tenant, nome, email: `${nome}@x.com`, papel: 'BARBER', ativo: true, atende: true, horarios: semana, folgas: [], permissoes: { recebeAvisos: false }, criadoEm: new Date() }
}

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  const dono = repositorios.equipe.itens[0]!
  const joao = barbeiro(tenant, 'João')
  const pedro = barbeiro(tenant, 'Pedro')
  repositorios.equipe.itens.push(joao, pedro)
  let sorteio = 0
  const dependencias: DependenciasDaReserva = { repositorios, chaveDeDados: undefined, agora: AGORA, sortearCodigo: () => `BLQ${(sorteio += 1).toString().padStart(3, '0')}` }
  return { repositorios, tenant, dono, joao, pedro, dependencias }
}

describe('bloquearHorario', () => {
  it('grava um agendamento confirmado de 1h, sem cliente e marcado como bloqueio, sem ações', async () => {
    const c = await cenario()
    const { codigo } = await bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: c.joao._id.toHexString() }, c.dependencias)
    const salvo = await c.repositorios.agenda.buscarPorCodigo(c.tenant, codigo)
    expect(salvo).toMatchObject({ status: 'CONFIRMED', bloqueio: true, duracaoMin: 60, preco: 0 })
    expect(salvo?.blocos[0]?.inicio.toISOString()).toBe('2026-12-03T17:00:00.000Z')
    expect(salvo?.blocos[0]?.fim.toISOString()).toBe('2026-12-03T18:00:00.000Z')
    expect(acoesDisponiveis(c.dono, salvo!)).toEqual([])
  })

  it('o horário bloqueado passa a ocupar o barbeiro, mas não o outro', async () => {
    const c = await cenario()
    const joao = c.joao._id.toHexString()
    await bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: joao }, c.dependencias)
    await expect(bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: joao }, c.dependencias)).rejects.toMatchObject({ codigo: 'HORARIO_INDISPONIVEL' })
    await expect(bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: c.pedro._id.toHexString() }, c.dependencias)).resolves.toBeDefined()
  })

  it('o barbeiro só bloqueia a própria agenda; sem barbeiroId vale quem está logado', async () => {
    const c = await cenario()
    await expect(bloquearHorario(c.joao, { data: DIA, hora: '10:00', barbeiroId: c.pedro._id.toHexString() }, c.dependencias)).rejects.toMatchObject({ status: 403 })
    const { codigo } = await bloquearHorario(c.joao, { data: DIA, hora: '10:00' }, c.dependencias)
    const salvo = await c.repositorios.agenda.buscarPorCodigo(c.tenant, codigo)
    expect(salvo?.blocos[0]?.barbeiroId?.equals(c.joao._id)).toBe(true)
  })

  it('quem não atende (o admin sem barbeiroId) recebe 404 em vez de bloquear uma agenda que não existe', async () => {
    const c = await cenario()
    await expect(bloquearHorario(c.dono, { data: DIA, hora: '10:00' }, c.dependencias)).rejects.toMatchObject({ status: 404 })
  })
})

describe('desbloquearHorario', () => {
  it('apaga o bloqueio e libera o horário', async () => {
    const c = await cenario()
    const joao = c.joao._id.toHexString()
    const { codigo } = await bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: joao }, c.dependencias)
    await desbloquearHorario(c.dono, codigo, c.dependencias)
    expect(await c.repositorios.agenda.buscarPorCodigo(c.tenant, codigo)).toBeNull()
    await expect(bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: joao }, c.dependencias)).resolves.toBeDefined()
  })

  it('não apaga atendimento de cliente nem bloqueio de outro barbeiro', async () => {
    const c = await cenario()
    const { codigo } = await bloquearHorario(c.dono, { data: DIA, hora: '14:00', barbeiroId: c.pedro._id.toHexString() }, c.dependencias)
    await expect(desbloquearHorario(c.joao, codigo, c.dependencias)).rejects.toMatchObject({ status: 403 })
    const atendimento = { ...(await c.repositorios.agenda.buscarPorCodigo(c.tenant, codigo))!, _id: new ObjectId(), codigo: 'CLI001', bloqueio: undefined }
    c.repositorios.agenda.itens.push(atendimento)
    await expect(desbloquearHorario(c.dono, 'CLI001', c.dependencias)).rejects.toMatchObject({ status: 404 })
    expect(await c.repositorios.agenda.buscarPorCodigo(c.tenant, 'CLI001')).not.toBeNull()
  })
})
