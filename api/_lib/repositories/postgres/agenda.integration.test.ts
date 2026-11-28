import { ObjectId } from '../../models/objectId.ts'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import type { AgendamentoDoc } from '../../models/documentos.ts'
import type { JanelaDaAgenda, Ocupacao } from '../contratos.ts'
import { abrirBancoDeTeste, agendamentoDeTeste, fecharBancoDeTeste, novoTenant, URL_DE_TESTE, type BancoDeTeste } from './ambienteDeIntegracao.ts'

const DIA: JanelaDaAgenda = { de: new Date('2026-11-22T03:00:00Z'), ate: new Date('2026-11-23T03:00:00Z') }
const NOVE_HORAS = '2026-11-22T12:00:00.000Z'
const NOVE_E_MEIA = '2026-11-22T12:30:00.000Z'

describe.skipIf(!URL_DE_TESTE)('PostgresRepositorioAgenda (precisa de TEST_DATABASE_URL)', () => {
  let banco: BancoDeTeste
  beforeAll(async () => {
    banco = await abrirBancoDeTeste()
  })
  afterAll(async () => {
    if (banco) await fecharBancoDeTeste(banco)
  })

  /** `montar` típico do service: só cria se a janela está livre. */
  const montarSeLivre = (novo: AgendamentoDoc) => (ocupacoes: Ocupacao[]) => (ocupacoes.length === 0 ? novo : null)

  it('devolve o agendamento como foi gravado, com ObjectId e Date de volta nos blocos', async () => {
    const tenant = novoTenant()
    const original = agendamentoDeTeste(tenant, { codigo: 'ABC123', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })
    await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => original)
    const lido = await banco.repositorios.agenda.buscarPorCodigo(tenant, 'ABC123')
    expect(lido).toEqual(original)
    expect(lido?.blocos[0]?.barbeiroId).toBeInstanceOf(ObjectId)
    expect(lido?.blocos[0]?.inicio).toBeInstanceOf(Date)
  })

  it('com várias reservas ao mesmo tempo para o mesmo horário, só uma é criada', async () => {
    const tenant = novoTenant()
    const barbeiro = new ObjectId()
    const pedidos = Array.from({ length: 8 }, (_, i) => agendamentoDeTeste(tenant, { codigo: `C${i}`, inicio: NOVE_HORAS, fim: NOVE_E_MEIA, barbeiroId: barbeiro }))
    const resultados = await Promise.all(pedidos.map((novo) => banco.repositorios.agenda.criarSeLivre(tenant, DIA, montarSeLivre(novo))))
    expect(resultados.filter((resultado) => resultado === 'CRIADO')).toHaveLength(1)
    expect(resultados.filter((resultado) => resultado === 'OCUPADO')).toHaveLength(7)
    expect(await banco.repositorios.agenda.listarOcupacoes(tenant, DIA.de, DIA.ate)).toHaveLength(1)
  })

  it('tenants diferentes não esperam nem enxergam a agenda um do outro', async () => {
    const [um, outro] = [novoTenant(), novoTenant()]
    const resultados = await Promise.all([um, outro].map((tenant) => banco.repositorios.agenda.criarSeLivre(tenant, DIA, montarSeLivre(agendamentoDeTeste(tenant, { codigo: 'IGUAL1', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })))))
    expect(resultados).toEqual(['CRIADO', 'CRIADO'])
  })

  it('código curto repetido no tenant vira CODIGO_REPETIDO e não grava nada', async () => {
    const tenant = novoTenant()
    const primeiro = agendamentoDeTeste(tenant, { codigo: 'REPETE', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })
    const segundo = agendamentoDeTeste(tenant, { codigo: 'REPETE', inicio: '2026-11-22T14:00:00.000Z', fim: '2026-11-22T14:30:00.000Z' })
    expect(await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => primeiro)).toBe('CRIADO')
    expect(await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => segundo)).toBe('CODIGO_REPETIDO')
    expect(await banco.repositorios.agenda.listarNoPeriodo(tenant, DIA.de, DIA.ate)).toHaveLength(1)
  })

  it('só os status que ocupam a agenda entram nas ocupações', async () => {
    const tenant = novoTenant()
    const barbeiro = new ObjectId()
    const cancelado = agendamentoDeTeste(tenant, { codigo: 'CANCEL', inicio: NOVE_HORAS, fim: NOVE_E_MEIA, status: 'CANCELLED', barbeiroId: barbeiro })
    const semBarbeiro = agendamentoDeTeste(tenant, { codigo: 'LIVRE1', inicio: '2026-11-22T14:00:00.000Z', fim: '2026-11-22T14:30:00.000Z', barbeiroId: null })
    await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => cancelado)
    await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => semBarbeiro)
    const ocupacoes = await banco.repositorios.agenda.listarOcupacoes(tenant, DIA.de, DIA.ate)
    expect(ocupacoes).toEqual([{ barbeiroId: null, inicio: new Date('2026-11-22T14:00:00.000Z'), fim: new Date('2026-11-22T14:30:00.000Z') }])
  })

  it('lista no período só quem toca a janela, em ordem de início', async () => {
    const tenant = novoTenant()
    const tarde = agendamentoDeTeste(tenant, { codigo: 'TARDE1', inicio: '2026-11-22T17:00:00.000Z', fim: '2026-11-22T17:30:00.000Z' })
    const manha = agendamentoDeTeste(tenant, { codigo: 'MANHA1', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })
    const outroDia = agendamentoDeTeste(tenant, { codigo: 'OUTRO1', inicio: '2026-11-25T12:00:00.000Z', fim: '2026-11-25T12:30:00.000Z' })
    for (const novo of [tarde, manha, outroDia]) await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => novo)
    const codigos = (await banco.repositorios.agenda.listarNoPeriodo(tenant, DIA.de, DIA.ate)).map((agendamento) => agendamento.codigo)
    expect(codigos).toEqual(['MANHA1', 'TARDE1'])
  })

  it('troca o status só se o atual é um dos esperados', async () => {
    const tenant = novoTenant()
    const novo = agendamentoDeTeste(tenant, { codigo: 'STATUS', inicio: NOVE_HORAS, fim: NOVE_E_MEIA, status: 'CONFIRMED' })
    await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => novo)
    expect(await banco.repositorios.agenda.atualizarStatus(tenant, novo._id, ['AWAITING_CONTACT'], 'CANCELLED')).toBe(false)
    expect(await banco.repositorios.agenda.atualizarStatus(tenant, novo._id, ['CONFIRMED'], 'COMPLETED')).toBe(true)
    expect((await banco.repositorios.agenda.buscarPorCodigo(tenant, 'STATUS'))?.status).toBe('COMPLETED')
  })

  it('não troca o status de um agendamento de outro tenant', async () => {
    const [dono, intruso] = [novoTenant(), novoTenant()]
    const novo = agendamentoDeTeste(dono, { codigo: 'ALHEIO', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })
    await banco.repositorios.agenda.criarSeLivre(dono, DIA, () => novo)
    expect(await banco.repositorios.agenda.atualizarStatus(intruso, novo._id, ['CONFIRMED'], 'CANCELLED')).toBe(false)
  })

  it('cancela só os aguardando contato criados antes do limite e diz quantos', async () => {
    const tenant = novoTenant()
    const velho = agendamentoDeTeste(tenant, { codigo: 'VELHO1', inicio: NOVE_HORAS, fim: NOVE_E_MEIA, status: 'AWAITING_CONTACT', criadoEm: new Date('2026-11-20T10:00:00Z') })
    const recente = agendamentoDeTeste(tenant, { codigo: 'NOVO01', inicio: '2026-11-22T14:00:00.000Z', fim: '2026-11-22T14:30:00.000Z', status: 'AWAITING_CONTACT', criadoEm: new Date('2026-11-21T14:00:00Z') })
    for (const novo of [velho, recente]) await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => novo)
    expect(await banco.repositorios.agenda.cancelarSemContatoCriadosAntes(tenant, new Date('2026-11-21T00:00:00Z'))).toBe(1)
    expect((await banco.repositorios.agenda.buscarPorCodigo(tenant, 'VELHO1'))?.status).toBe('CANCELLED')
    expect((await banco.repositorios.agenda.buscarPorCodigo(tenant, 'NOVO01'))?.status).toBe('AWAITING_CONTACT')
  })

  it('conta, lista e transfere os agendamentos do cliente', async () => {
    const tenant = novoTenant()
    const antigo = agendamentoDeTeste(tenant, { codigo: 'CLI001', inicio: NOVE_HORAS, fim: NOVE_E_MEIA, clienteId: 'navegador-1', criadoEm: new Date('2026-11-01T10:00:00Z') })
    const recente = agendamentoDeTeste(tenant, { codigo: 'CLI002', inicio: '2026-11-22T14:00:00.000Z', fim: '2026-11-22T14:30:00.000Z', clienteId: 'navegador-1', criadoEm: new Date('2026-11-10T10:00:00Z') })
    for (const novo of [antigo, recente]) await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => novo)
    expect(await banco.repositorios.agenda.contarAtivosDoCliente(tenant, 'navegador-1', new Date('2026-11-22T00:00:00Z'))).toBe(2)
    expect(await banco.repositorios.agenda.contarAtivosDoCliente(tenant, 'navegador-1', new Date('2026-11-22T13:00:00Z'))).toBe(1)
    expect((await banco.repositorios.agenda.listarDoCliente(tenant, 'navegador-1')).map((agendamento) => agendamento.codigo)).toEqual(['CLI002', 'CLI001'])
    await banco.repositorios.agenda.transferirDoCliente(tenant, 'navegador-1', 'conta@x.com')
    expect(await banco.repositorios.agenda.listarDoCliente(tenant, 'navegador-1')).toHaveLength(0)
    expect(await banco.repositorios.agenda.listarDoCliente(tenant, 'conta@x.com')).toHaveLength(2)
  })

  it('lista os ativos que terminam depois do instante pedido', async () => {
    const tenant = novoTenant()
    const acabou = agendamentoDeTeste(tenant, { codigo: 'ACABOU', inicio: NOVE_HORAS, fim: NOVE_E_MEIA })
    const futuro = agendamentoDeTeste(tenant, { codigo: 'FUTURO', inicio: '2026-11-22T17:00:00.000Z', fim: '2026-11-22T17:30:00.000Z' })
    for (const novo of [acabou, futuro]) await banco.repositorios.agenda.criarSeLivre(tenant, DIA, () => novo)
    const ativos = await banco.repositorios.agenda.listarAtivosAPartirDe(tenant, new Date('2026-11-22T13:00:00Z'))
    expect(ativos.map((agendamento) => agendamento.codigo)).toEqual(['FUTURO'])
  })
})
