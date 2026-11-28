import { ObjectId } from '../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { StatusAgendamento } from '../../../shared/contracts.ts'
import type { AgendamentoDoc, EstatisticaMensalDoc, ServicoReservadoDoc } from '../models/documentos.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import { calcularEstatisticasDeServicos, estatisticasDeServicos, primeiroDiaDoPeriodo } from './estatisticasDeServicos.ts'
import { criarTenant } from './provisionamento.ts'

const FUSO = 'America/Sao_Paulo'
const HOJE = '2026-11-22'
const CORTE = new ObjectId()
const BARBA = new ObjectId()

const servico = (servicoId: ObjectId, nome: string, preco: number): ServicoReservadoDoc => ({ servicoId, nome, preco, duracaoMin: 30, respostas: [] })

/** Meio-dia em Brasília (15h UTC) do `dia`: longe da virada do dia nos dois fusos. */
function agendar(dia: string, servicos: ServicoReservadoDoc[][], status: StatusAgendamento = 'COMPLETED'): AgendamentoDoc {
  const inicio = new Date(`${dia}T15:00:00Z`)
  const blocos = servicos.map((lista, indice) => ({ pessoa: `P${indice}`, barbeiroId: null, inicio, fim: new Date(inicio.getTime() + 1_800_000), servicos: lista }))
  return { _id: new ObjectId(), tenant: 't', codigo: 'ABC234', clienteId: 'c', status, blocos, duracaoMin: 30, preco: 0, criadoEm: inicio }
}

const calcular = (agendamentos: AgendamentoDoc[], mensais: EstatisticaMensalDoc[] = []) => calcularEstatisticasDeServicos(agendamentos, mensais, HOJE, FUSO)

describe('primeiroDiaDoPeriodo', () => {
  it('volta meses atravessando a virada do ano', () => {
    expect(primeiroDiaDoPeriodo(HOJE, 11)).toBe('2025-12-01')
    expect(primeiroDiaDoPeriodo('2026-01-05', 0)).toBe('2026-01-01')
    expect(primeiroDiaDoPeriodo('2026-01-05', 1)).toBe('2025-12-01')
  })
})

describe('estatísticas de serviços: contagem', () => {
  it('soma por dia e serviço, com quantidade e receita, do dia mais antigo ao mais novo', () => {
    const resultado = calcular([
      agendar('2026-11-10', [[servico(CORTE, 'Corte', 40), servico(BARBA, 'Barba', 25)], [servico(CORTE, 'Corte', 40)]]),
      agendar('2026-09-01', [[servico(CORTE, 'Corte', 40)]]),
    ])
    const linha = (dia: string, id: ObjectId, quantidade: number, receita: number) => ({ dia, servicoId: id.toHexString(), quantidade, receita })
    const esperado = [linha('2026-09-01', CORTE, 1, 40), ...[linha('2026-11-10', CORTE, 2, 80), linha('2026-11-10', BARBA, 1, 25)].sort((a, b) => a.servicoId.localeCompare(b.servicoId))]
    expect(resultado.dias).toEqual(esperado)
  })

  it('só conta atendimento concluído, dentro do período', () => {
    const resultado = calcular([
      agendar('2026-11-10', [[servico(CORTE, 'Corte', 40)]], 'CANCELLED'),
      agendar('2026-11-11', [[servico(CORTE, 'Corte', 40)]], 'CONFIRMED'),
      agendar('2026-08-31', [[servico(CORTE, 'Corte', 40)]]),
      agendar('2026-09-01', [[servico(CORTE, 'Corte', 40)]]),
    ])
    expect(resultado.dias.map((linha) => linha.dia)).toEqual(['2026-09-01'])
  })

  it('conta o concluído com data futura, dentro do dia de hoje', () => {
    const resultado = calcular([agendar('2026-11-25', [[servico(CORTE, 'Corte', 40)]])])
    expect(resultado.dias).toEqual([{ dia: HOJE, servicoId: CORTE.toHexString(), quantidade: 1, receita: 40 }])
  })

  it('usa o nome do atendimento mais recente quando o serviço foi renomeado', () => {
    const resultado = calcular([agendar('2026-10-01', [[servico(CORTE, 'Corte', 40)]]), agendar('2026-11-01', [[servico(CORTE, 'Corte social', 45)]])])
    expect(resultado.servicos).toEqual([{ servicoId: CORTE.toHexString(), nome: 'Corte social' }])
  })

  it('sem atendimentos devolve tudo vazio e o início do período', () => {
    expect(calcular([])).toEqual({ hoje: HOJE, desde: '2026-09-01', desdeDoDetalhe: '2026-09-01', servicos: [], dias: [], meses: [] })
  })

  it('o dia vem do fuso da barbearia: 01h UTC do dia 10 ainda é dia 9 em Brasília', () => {
    const noite = agendar('2026-11-10', [[servico(CORTE, 'Corte', 40)]])
    noite.blocos[0]!.inicio = new Date('2026-11-10T01:00:00Z')
    expect(calcular([noite]).dias.map((linha) => linha.dia)).toEqual(['2026-11-09'])
  })
})

const mensal = (mes: string, servicos: { id: ObjectId; nome: string; quantidade: number; receita: number }[]): EstatisticaMensalDoc => ({
  _id: new ObjectId(), tenant: 't', mes, fechadoEm: new Date(), servicos: servicos.map(({ id, ...resto }) => ({ servicoId: id, ...resto })),
})

describe('estatísticas de serviços: meses já resumidos', () => {
  it('traz o resumo dos meses anteriores ao detalhe e ignora os que o detalhe já cobre', () => {
    const resultado = calcular([], [mensal('2025-12', [{ id: CORTE, nome: 'Corte', quantidade: 7, receita: 280 }]), mensal('2026-09', [{ id: CORTE, nome: 'Corte', quantidade: 9, receita: 360 }])])
    expect(resultado.meses).toEqual([{ mes: '2025-12', servicoId: CORTE.toHexString(), quantidade: 7, receita: 280 }])
    expect(resultado.desde).toBe('2025-12-01')
    expect(resultado.desdeDoDetalhe).toBe('2026-09-01')
  })

  it('o nome mais recente vence: o do detalhe por dia sobrepõe o do resumo antigo', () => {
    const resultado = calcular([agendar('2026-11-01', [[servico(CORTE, 'Corte social', 45)]])], [mensal('2025-12', [{ id: CORTE, nome: 'Corte', quantidade: 1, receita: 40 }])])
    expect(resultado.servicos).toEqual([{ servicoId: CORTE.toHexString(), nome: 'Corte social' }])
  })
})

describe('estatísticas de serviços: fechamento dos meses', () => {
  const agora = new Date('2026-11-22T15:00:00Z')

  async function cenario(): Promise<{ repositorios: FakeRepositorios; tenant: string }> {
    const repositorios = new FakeRepositorios()
    return { repositorios, tenant: await criarTenant(repositorios, { nome: 'Casa' }) }
  }

  const guardar = (repositorios: FakeRepositorios, tenant: string, dia: string, status: StatusAgendamento = 'COMPLETED') => {
    repositorios.agenda.itens.push({ ...agendar(dia, [[servico(CORTE, 'Corte', 40)]], status), tenant })
  }

  it('fecha cada mês encerrado, inclusive os sem atendimento, e nunca o mês de hoje', async () => {
    const { repositorios, tenant } = await cenario()
    guardar(repositorios, tenant, '2026-07-10')
    guardar(repositorios, tenant, '2026-07-11', 'CANCELLED')
    guardar(repositorios, tenant, '2026-09-05')
    guardar(repositorios, tenant, '2026-11-10')
    const resultado = await estatisticasDeServicos(repositorios, tenant, agora)
    const mensais = await repositorios.estatisticas.listarMensais(tenant)
    expect(mensais.map((item) => [item.mes, item.servicos.reduce((soma, servicoDoMes) => soma + servicoDoMes.quantidade, 0)])).toEqual([['2026-07', 1], ['2026-08', 0], ['2026-09', 1], ['2026-10', 0]])
    expect(resultado.meses).toEqual([{ mes: '2026-07', servicoId: CORTE.toHexString(), quantidade: 1, receita: 40 }])
    expect(resultado.dias.map((linha) => linha.dia)).toEqual(['2026-09-05', '2026-11-10'])
  })

  it('um mês fechado não é recalculado nem reescrito, mesmo que o bruto mude ou suma', async () => {
    const { repositorios, tenant } = await cenario()
    guardar(repositorios, tenant, '2026-07-10')
    await estatisticasDeServicos(repositorios, tenant, agora)
    repositorios.agenda.itens.length = 0
    const resultado = await estatisticasDeServicos(repositorios, tenant, agora)
    expect(repositorios.estatisticas.itens).toHaveLength(4)
    expect(resultado.meses.map((linha) => [linha.mes, linha.quantidade])).toEqual([['2026-07', 1]])
  })

  it('no mês seguinte fecha só o que falta', async () => {
    const { repositorios, tenant } = await cenario()
    guardar(repositorios, tenant, '2026-10-20')
    await estatisticasDeServicos(repositorios, tenant, agora)
    guardar(repositorios, tenant, '2026-11-20')
    await estatisticasDeServicos(repositorios, tenant, new Date('2026-12-02T15:00:00Z'))
    const mensais = await repositorios.estatisticas.listarMensais(tenant)
    expect(mensais.map((item) => item.mes)).toEqual(['2026-10', '2026-11'])
    expect(mensais.at(-1)?.servicos[0]?.quantidade).toBe(1)
  })

  it('sem nenhum atendimento não grava nada', async () => {
    const { repositorios, tenant } = await cenario()
    await estatisticasDeServicos(repositorios, tenant, agora)
    expect(repositorios.estatisticas.itens).toEqual([])
  })
})
