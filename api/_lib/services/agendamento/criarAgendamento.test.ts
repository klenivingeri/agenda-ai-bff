import { ObjectId } from '../../models/objectId.ts'
import { describe, expect, it } from 'vitest'
import type { PedidoAgendamentoDto } from '../../../../shared/contracts.ts'
import type { MembroEquipeDoc, ServicoDoc } from '../../models/documentos.ts'
import { FakeRepositorios } from '../../repositories/fakes.ts'
import { decifrar } from '../cifra.ts'
import { criarTenant } from '../provisionamento.ts'
import { criarAgendamento, type DependenciasDoPedidoDoCliente } from './criarAgendamento.ts'

const CHAVE = 'ab'.repeat(32)
const CLIENTE = '11111111-1111-4111-8111-111111111111'
const OUTRO_CLIENTE = '22222222-2222-4222-8222-222222222222'
/** Sábado, 21/11/2026, 12:00 em São Paulo (UTC-3). */
const AGORA = new Date('2026-11-21T15:00:00Z')
/** Domingo 22/11, 09:00 local. */
const INICIO = '2026-11-22T12:00:00.000Z'

const semana = Array.from({ length: 7 }, (_, diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: null }))

function barbeiro(tenant: string, nome: string): MembroEquipeDoc {
  return {
    _id: new ObjectId(), tenant, nome, email: `${nome}@x.com`, senhaHash: 'x', papel: 'BARBER', ativo: true, atende: true,
    horarios: semana, folgas: [], permissoes: { recebeAvisos: false, confirmaContato: false }, criadoEm: new Date(),
  }
}

function servico(tenant: string, nome: string, preco: number, duracaoBaseMin: number): ServicoDoc {
  return { _id: new ObjectId(), tenant, categoriaId: new ObjectId(), subcategoria: null, nome, descricao: '', preco, duracaoBaseMin, ordem: 0, ativo: true, restricaoCombinacao: [], perguntas: [] }
}

async function cenario() {
  const repositorios = new FakeRepositorios()
  const tenant = await criarTenant(repositorios, { nome: 'Casa' })
  const joao = barbeiro(tenant, 'João')
  const pedro = barbeiro(tenant, 'Pedro')
  repositorios.equipe.itens.push(joao, pedro)
  const cabelo = servico(tenant, 'Cabelo', 40, 30)
  const barba = servico(tenant, 'Barba', 25, 15)
  repositorios.catalogo.servicos.push(cabelo, barba)
  const configuracao = await repositorios.configuracoes.buscar(tenant)
  if (!configuracao) throw new Error('configuração ausente')
  configuracao.limiteAgendamentosAtivos = 5
  let sorteio = 0
  const dependencias: DependenciasDoPedidoDoCliente = { repositorios, chaveDeDados: CHAVE, agora: AGORA, login: { disponivel: true, contaLogada: false }, sortearCodigo: () => `COD${(sorteio += 1).toString().padStart(3, '0')}`.slice(0, 6) }
  return { repositorios, tenant, joao, pedro, cabelo, barba, configuracao, dependencias }
}

function pedido(servicos: ServicoDoc[], extra: Partial<PedidoAgendamentoDto> = {}): PedidoAgendamentoDto {
  return {
    nome: 'Carlos', telefone: '5511999998888', inicio: INICIO, barbeiroId: null,
    pessoas: [{ nome: 'Eu', itens: servicos.map((item) => ({ servicoId: item._id.toHexString(), respostas: {} })) }], ...extra,
  }
}

describe('criarAgendamento', () => {
  it('conta Google já é cliente verificado: no modo automático nasce confirmado, sem esperar o contato', async () => {
    const { tenant, cabelo, dependencias } = await cenario()
    const criado = await criarAgendamento(tenant, 'ana@x.com', pedido([cabelo]), dependencias)
    expect(criado).toMatchObject({ status: 'CONFIRMED', contatoConfirmado: true })
  })

  it('cria o agendamento com preço e duração recalculados no servidor e contato aguardando', async () => {
    const { tenant, cabelo, barba, dependencias } = await cenario()
    const criado = await criarAgendamento(tenant, CLIENTE, pedido([cabelo, barba]), dependencias)
    expect(criado).toMatchObject({ status: 'AWAITING_CONTACT', duracaoMin: 45, preco: 65, contatoConfirmado: false, inicio: INICIO, fim: '2026-11-22T12:45:00.000Z' })
    expect(criado.codigo).toHaveLength(6)
    expect(criado.blocos[0]?.barbeiroNome).toMatch(/João|Pedro/)
  })

  it('guarda o telefone cifrado e não devolve o ID do navegador', async () => {
    const { repositorios, tenant, cabelo, dependencias } = await cenario()
    const criado = await criarAgendamento(tenant, CLIENTE, pedido([cabelo]), dependencias)
    const cliente = await repositorios.clientes.buscarPorClienteId(tenant, CLIENTE)
    expect(cliente?.telefoneCifrado).not.toContain('5511999998888')
    expect(decifrar(cliente?.telefoneCifrado ?? '', CHAVE)).toBe('5511999998888')
    expect(JSON.stringify(criado)).not.toContain(CLIENTE)
  })

  it('no atendimento seguido, os blocos das pessoas ficam colados com o mesmo barbeiro', async () => {
    const { tenant, cabelo, barba, dependencias } = await cenario()
    const duas = pedido([], { pessoas: [{ nome: 'Eu', itens: [{ servicoId: cabelo._id.toHexString(), respostas: {} }] }, { nome: 'Filho', itens: [{ servicoId: barba._id.toHexString(), respostas: {} }] }] })
    const criado = await criarAgendamento(tenant, CLIENTE, duas, dependencias)
    expect(criado.blocos.map((bloco) => [bloco.pessoa, bloco.inicio, bloco.fim])).toEqual([
      ['Eu', '2026-11-22T12:00:00.000Z', '2026-11-22T12:30:00.000Z'],
      ['Filho', '2026-11-22T12:30:00.000Z', '2026-11-22T12:45:00.000Z'],
    ])
    expect(criado.blocos[0]?.barbeiroId).toBe(criado.blocos[1]?.barbeiroId)
  })

  it('no modo MANUAL nasce aguardando aprovação; com contato já confirmado no AUTO, nasce confirmado', async () => {
    const { repositorios, tenant, cabelo, configuracao, dependencias } = await cenario()
    configuracao.modoConfirmacao = 'MANUAL'
    expect((await criarAgendamento(tenant, CLIENTE, pedido([cabelo]), dependencias)).status).toBe('PENDING_APPROVAL')
    configuracao.modoConfirmacao = 'AUTO'
    const cliente = await repositorios.clientes.buscarPorClienteId(tenant, OUTRO_CLIENTE)
    expect(cliente).toBeNull()
    await repositorios.clientes.salvar({ _id: new ObjectId(), tenant, clienteId: OUTRO_CLIENTE, nome: 'Ana', telefoneCifrado: 'x', contatoConfirmadoEm: AGORA, contatoConfirmadoPor: new ObjectId(), criadoEm: AGORA })
    const confirmado = await criarAgendamento(tenant, OUTRO_CLIENTE, pedido([cabelo], { inicio: '2026-11-22T14:00:00.000Z' }), dependencias)
    expect(confirmado).toMatchObject({ status: 'CONFIRMED', contatoConfirmado: true })
  })

  it('o segundo pedido do mesmo horário vai para outro barbeiro e o terceiro é recusado com 409', async () => {
    const { tenant, cabelo, dependencias } = await cenario()
    const primeiro = await criarAgendamento(tenant, CLIENTE, pedido([cabelo]), dependencias)
    const segundo = await criarAgendamento(tenant, OUTRO_CLIENTE, pedido([cabelo]), dependencias)
    expect(segundo.blocos[0]?.barbeiroId).not.toBe(primeiro.blocos[0]?.barbeiroId)
    await expect(criarAgendamento(tenant, '33333333-3333-4333-8333-333333333333', pedido([cabelo]), dependencias)).rejects.toMatchObject({ status: 409, codigo: 'HORARIO_INDISPONIVEL' })
  })

  it('respeita o barbeiro escolhido e recusa a escolha quando a barbearia não permite', async () => {
    const { tenant, pedro, cabelo, configuracao, dependencias } = await cenario()
    const escolhido = await criarAgendamento(tenant, CLIENTE, pedido([cabelo], { barbeiroId: pedro._id.toHexString() }), dependencias)
    expect(escolhido.blocos[0]?.barbeiroNome).toBe('Pedro')
    configuracao.clienteEscolheBarbeiro = false
    await expect(criarAgendamento(tenant, OUTRO_CLIENTE, pedido([cabelo], { barbeiroId: pedro._id.toHexString() }), dependencias)).rejects.toMatchObject({ codigo: 'BARBEIRO_NAO_ESCOLHIVEL' })
  })

  it.each([
    ['já passou', '2026-11-21T14:00:00.000Z'],
    ['está além dos 7 dias', '2026-11-30T12:00:00.000Z'],
    ['não é um horário da grade', '2026-11-22T12:07:00.000Z'],
  ])('recusa o início que %s', async (_motivo, inicio) => {
    const { tenant, cabelo, dependencias } = await cenario()
    await expect(criarAgendamento(tenant, CLIENTE, pedido([cabelo], { inicio }), dependencias)).rejects.toMatchObject({ status: 409, codigo: 'HORARIO_INDISPONIVEL' })
  })

  it('aceita o início além dos 7 dias quando a barbearia libera mais dias, e recusa depois do novo limite', async () => {
    const { tenant, cabelo, configuracao, dependencias } = await cenario()
    configuracao.diasParaAgendar = 10
    const criado = await criarAgendamento(tenant, CLIENTE, pedido([cabelo], { inicio: '2026-11-30T12:00:00.000Z' }), dependencias)
    expect(criado.inicio).toBe('2026-11-30T12:00:00.000Z')
    await expect(criarAgendamento(tenant, OUTRO_CLIENTE, pedido([cabelo], { inicio: '2026-12-01T12:00:00.000Z' }), dependencias)).rejects.toMatchObject({ codigo: 'HORARIO_INDISPONIVEL' })
  })

  it('recusa quando o cliente já está no limite de agendamentos ativos', async () => {
    const { tenant, cabelo, configuracao, dependencias } = await cenario()
    configuracao.limiteAgendamentosAtivos = 1
    await criarAgendamento(tenant, CLIENTE, pedido([cabelo]), dependencias)
    await expect(criarAgendamento(tenant, CLIENTE, pedido([cabelo], { inicio: '2026-11-22T15:00:00.000Z' }), dependencias)).rejects.toMatchObject({ codigo: 'LIMITE_DE_AGENDAMENTOS' })
  })

  it('sorteia outro código quando o primeiro já existe', async () => {
    const { tenant, cabelo, dependencias } = await cenario()
    const codigos = ['AAAAAA', 'AAAAAA', 'BBBBBB']
    const comRepeticao = { ...dependencias, sortearCodigo: () => codigos.shift() ?? 'ZZZZZZ' }
    const primeiro = await criarAgendamento(tenant, CLIENTE, pedido([cabelo]), comRepeticao)
    const segundo = await criarAgendamento(tenant, OUTRO_CLIENTE, pedido([cabelo], { inicio: '2026-11-22T15:00:00.000Z' }), comRepeticao)
    expect([primeiro.codigo, segundo.codigo]).toEqual(['AAAAAA', 'BBBBBB'])
  })

  it('não grava telefone sem a chave de dados configurada', async () => {
    const { tenant, cabelo, dependencias } = await cenario()
    await expect(criarAgendamento(tenant, CLIENTE, pedido([cabelo]), { ...dependencias, chaveDeDados: undefined })).rejects.toMatchObject({ status: 500, codigo: 'CHAVE_DE_DADOS_AUSENTE' })
  })
})
