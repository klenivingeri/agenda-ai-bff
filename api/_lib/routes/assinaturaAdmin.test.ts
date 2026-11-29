import { describe, expect, it } from 'vitest'
import type { AssinaturaDoPainelDto, IniciarAssinaturaRespostaDto, MembroAdminDto, NovoMembroPedidoDto } from '../../../shared/contracts.ts'
import { criarAplicacao, type AplicacaoFetch } from '../aplicacao.ts'
import { ErroHttp } from '../http/ErroHttp.ts'
import { FakeRepositorios } from '../repositories/fakes.ts'
import type { ApiDeAssinaturas, AssinaturaNoMercadoPago, MudancaDeAssinatura, PedidoDeAssinatura } from '../services/mercadoPago.ts'
import { criarAdmin, criarTenant } from '../services/provisionamento.ts'
import { ROTAS } from './index.ts'
import { verificarGoogleDeTeste } from './googleDeTeste.ts'

const ambiente = { databaseUrl: 'postgres://x', sessionSecret: 'z'.repeat(32), googleClientId: 'teste' }

/** Mercado Pago em memória: o que o BFF consulta (assinaturas e cobranças) e o que ele cria, atualiza e cancela. */
class FakeMercadoPago implements ApiDeAssinaturas {
  readonly assinaturas = new Map<string, AssinaturaNoMercadoPago>()
  readonly cobrancas = new Map<string, string>()
  readonly canceladas: string[] = []
  readonly criadas: PedidoDeAssinatura[] = []
  readonly atualizadas: { id: string; mudanca: MudancaDeAssinatura }[] = []
  consultas = 0
  recusarAtualizacao = false
  falharConsulta = false

  async buscarAssinatura(id: string): Promise<AssinaturaNoMercadoPago | null> {
    this.consultas += 1
    if (this.falharConsulta) throw new ErroHttp(502, 'MERCADO_PAGO_RECUSOU', 'fora do ar')
    return this.assinaturas.get(id) ?? null
  }

  async criarAssinatura(pedido: PedidoDeAssinatura): Promise<{ id: string; checkoutUrl: string }> {
    this.criadas.push(pedido)
    return { id: `nova-${this.criadas.length}`, checkoutUrl: `https://mp.exemplo/checkout?nova-${this.criadas.length}` }
  }

  async atualizarAssinatura(id: string, mudanca: MudancaDeAssinatura): Promise<void> {
    if (this.recusarAtualizacao) throw new ErroHttp(502, 'MERCADO_PAGO_RECUSOU', 'recusou')
    this.atualizadas.push({ id, mudanca })
  }

  async buscarAssinaturaDaCobranca(cobrancaId: string): Promise<string | null> {
    return this.cobrancas.get(cobrancaId) ?? null
  }

  async cancelarAssinatura(id: string): Promise<void> {
    this.canceladas.push(id)
  }
}

interface Cenario {
  aplicacao: AplicacaoFetch
  repositorios: FakeRepositorios
  mercadoPago: FakeMercadoPago
  cookie: Record<string, string>
}

function enviar(metodo: string, caminho: string, corpo?: unknown, cabecalhos: Record<string, string> = {}): Request {
  const tipo: Record<string, string> = corpo === undefined ? {} : { 'content-type': 'application/json' }
  const comCorpo = corpo === undefined ? {} : { body: JSON.stringify(corpo) }
  return new Request(`http://localhost/api${caminho}`, { method: metodo, headers: { ...tipo, ...cabecalhos }, ...comCorpo })
}

async function montar(funcionariosPermitidos?: number, comMercadoPago = true, mercadoPagoBackUrlBase?: string): Promise<Cenario> {
  const repositorios = new FakeRepositorios()
  const mercadoPago = new FakeMercadoPago()
  const tenant = await criarTenant(repositorios, { nome: 'Casa', tenant: 'casa' })
  await criarAdmin(repositorios, { tenant, nome: 'Dono', email: 'dono@casa.com' })
  repositorios.barbearias.itens[0]!.assinatura = {
    periodo: 'mensal',
    inicio: new Date('2026-11-01T00:00:00Z'),
    validaAte: new Date('2027-02-01T00:00:00Z'),
    ...(funcionariosPermitidos === undefined ? {} : { funcionariosPermitidos }),
  }
  repositorios.sistema.valoresPadrao = { funcionarioCentavos: 500 }
  const aplicacao = criarAplicacao({ ambiente: { ...ambiente, mercadoPagoBackUrlBase }, rotas: ROTAS, obterRepositorios: async () => repositorios, verificarGoogle: verificarGoogleDeTeste, mercadoPago: comMercadoPago ? mercadoPago : undefined })
  const login = await aplicacao(enviar('POST', '/auth/google', { credencial: 'dono@casa.com' }, { 'x-tenant-id': tenant }))
  return { aplicacao, repositorios, mercadoPago, cookie: { cookie: (login.headers.get('set-cookie') ?? '').split(';')[0] ?? '' } }
}

const dias = [1, 2, 3].map((diaSemana) => ({ diaSemana, expediente: { inicio: '09:00', fim: '18:00' }, almoco: { inicio: '12:00', fim: '13:00' } }))

const novoMembro = (email: string, extra: Partial<NovoMembroPedidoDto> = {}): NovoMembroPedidoDto => ({
  nome: 'João',
  email,
  papel: 'BARBER',
  ativo: true,
  atende: true,
  horarios: dias,
  folgas: [],
  permissoes: { recebeAvisos: false, confirmaContato: false },
  ...extra,
})

const incluir = (cenario: Cenario, pedido: NovoMembroPedidoDto) => cenario.aplicacao(enviar('POST', '/painel/equipe', pedido, cenario.cookie))

const consultar = async (cenario: Cenario): Promise<AssinaturaDoPainelDto> => (await (await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).json()) as AssinaturaDoPainelDto

describe('assinatura do painel', () => {
  it('mostra plano, validade, vagas e os planos com o valor mensal', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    const dto = await consultar(cenario)
    expect(dto.assinatura).toMatchObject({ periodo: 'mensal', validaAte: '2027-02-01T00:00:00.000Z', funcionariosPermitidos: 2, funcionariosAtivos: 1, mensalidadeCentavos: 2790, renovacaoAutomatica: false })
    expect(dto.planos.map((plano) => [plano.nome, plano.mensalidadeCentavos])).toEqual([['Simples', 1790], ['Equipe', 2290], ['Time', 2790], ['Salão', 3290], ['Premium', 10000]])
  })

  it('só o admin abre a página', async () => {
    const cenario = await montar(1)
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura'))).status).toBe(401)
    cenario.repositorios.equipe.itens[0]!.papel = 'MANAGER'
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).status).toBe(403)
  })

  it('sem assinatura definida devolve null e todos os planos para assinar', async () => {
    const cenario = await montar()
    delete cenario.repositorios.barbearias.itens[0]!.assinatura
    const dto = await consultar(cenario)
    expect(dto).toMatchObject({ assinatura: null, usuariosEmUso: 1 })
    expect(dto.planos).toHaveLength(5)
  })
})

/** Assinatura autorizada da barbearia `casa` no plano de `funcionarios`, com a próxima cobrança em 29/12. */
const assinaturaRemota = (id: string, funcionarios: number, extra: Partial<AssinaturaNoMercadoPago> = {}): AssinaturaNoMercadoPago => ({
  id,
  status: 'authorized',
  externalReference: `casa:${funcionarios}`,
  proximoPagamento: new Date('2026-12-29T13:00:00Z'),
  iniciadaEm: new Date('2026-11-29T13:00:00Z'),
  valorCentavos: null,
  ...extra,
})

describe('vínculo da assinatura do Mercado Pago', () => {
  const vincular = (cenario: Cenario, preapprovalId: unknown) => cenario.aplicacao(enviar('POST', '/painel/assinatura/vinculo', { preapprovalId }, cenario.cookie))
  const codigoDoErro = async (resposta: Response) => ((await resposta.json()) as { erro: { codigo: string } }).erro.codigo

  it('libera o plano pago até o dia anterior à próxima cobrança', async () => {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 2))
    const resposta = await vincular(cenario, 'pre-1')
    expect(resposta.status).toBe(201)
    const dto = (await resposta.json()) as AssinaturaDoPainelDto
    expect(dto.assinatura).toMatchObject({ periodo: 'mensal', inicio: '2026-11-29T00:00:00.000Z', validaAte: '2026-12-28T00:00:00.000Z', funcionariosPermitidos: 2, renovacaoAutomatica: true })
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.mercadoPago).toEqual({ preapprovalId: 'pre-1', status: 'authorized' })
  })

  it('repetir o vínculo (F5 na volta do checkout) só sincroniza de novo, sem mudar o início', async () => {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1))
    await vincular(cenario, 'pre-1')
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { iniciadaEm: new Date('2026-12-05T00:00:00Z') }))
    expect((await vincular(cenario, 'pre-1')).status).toBe(201)
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.inicio).toEqual(new Date('2026-11-29T00:00:00Z'))
    expect(cenario.mercadoPago.canceladas).toEqual([])
  })

  it('trocar de plano cancela a assinatura anterior para não cobrar duas vezes', async () => {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1))
    cenario.mercadoPago.assinaturas.set('pre-2', assinaturaRemota('pre-2', 999, { iniciadaEm: new Date('2026-12-05T13:00:00Z') }))
    await vincular(cenario, 'pre-1')
    await vincular(cenario, 'pre-2')
    expect(cenario.mercadoPago.canceladas).toEqual(['pre-1'])
    expect((await consultar(cenario)).assinatura).toMatchObject({ funcionariosPermitidos: 999, mensalidadeCentavos: 10000 })
  })

  it('recusa id inválido, assinatura inexistente, de outro sistema, ainda não paga ou de outra barbearia', async () => {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('de-fora', assinaturaRemota('de-fora', 1, { externalReference: 'pedido-123' }))
    cenario.mercadoPago.assinaturas.set('de-outra', assinaturaRemota('de-outra', 1, { externalReference: 'outra:1' }))
    cenario.mercadoPago.assinaturas.set('pendente', assinaturaRemota('pendente', 1, { status: 'pending', proximoPagamento: null }))
    cenario.mercadoPago.assinaturas.set('alheia', assinaturaRemota('alheia', 1))
    expect((await vincular(cenario, '../x')).status).toBe(400)
    expect((await vincular(cenario, 7)).status).toBe(400)
    expect((await vincular(cenario, 'nao-existe')).status).toBe(404)
    expect(await codigoDoErro(await vincular(cenario, 'de-fora'))).toBe('ASSINATURA_DESCONHECIDA')
    expect(await codigoDoErro(await vincular(cenario, 'de-outra'))).toBe('ASSINATURA_DE_OUTRA_BARBEARIA')
    expect(await codigoDoErro(await vincular(cenario, 'pendente'))).toBe('ASSINATURA_NAO_AUTORIZADA')
    await criarTenant(cenario.repositorios, { nome: 'Outra', tenant: 'outra' })
    cenario.repositorios.barbearias.itens[1]!.assinatura = { periodo: 'mensal', inicio: new Date(), validaAte: new Date(), mercadoPago: { preapprovalId: 'alheia', status: 'authorized' } }
    expect(await codigoDoErro(await vincular(cenario, 'alheia'))).toBe('ASSINATURA_DE_OUTRA_BARBEARIA')
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.mercadoPago).toBeUndefined()
  })

  it('sem token do Mercado Pago no ambiente responde 503 e o resto da página segue', async () => {
    const cenario = await montar(0, false)
    expect((await vincular(cenario, 'pre-1')).status).toBe(503)
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).status).toBe(200)
  })
})

describe('webhook do Mercado Pago', () => {
  const avisar = (cenario: Cenario, corpo: unknown) => cenario.aplicacao(enviar('POST', '/mercadopago/webhook', corpo))

  async function comAssinatura(): Promise<Cenario> {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1))
    await cenario.aplicacao(enviar('POST', '/painel/assinatura/vinculo', { preapprovalId: 'pre-1' }, cenario.cookie))
    return cenario
  }

  it('a renovação empurra a validade um mês, sem login (o Mercado Pago não tem sessão)', async () => {
    const cenario = await comAssinatura()
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { proximoPagamento: new Date('2027-01-29T13:00:00Z') }))
    expect((await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })).status).toBe(200)
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.validaAte).toEqual(new Date('2027-01-28T00:00:00Z'))
  })

  it('aviso de cobrança recorrente acha a assinatura pela cobrança, e o formato antigo (query) também vale', async () => {
    const cenario = await comAssinatura()
    cenario.mercadoPago.cobrancas.set('cobranca-9', 'pre-1')
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { proximoPagamento: new Date('2027-01-29T13:00:00Z') }))
    await avisar(cenario, { type: 'subscription_authorized_payment', data: { id: 'cobranca-9' } })
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.validaAte).toEqual(new Date('2027-01-28T00:00:00Z'))
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { proximoPagamento: new Date('2027-02-28T13:00:00Z') }))
    await cenario.aplicacao(new Request('http://localhost/api/mercadopago/webhook?topic=subscription_preapproval&id=pre-1', { method: 'POST' }))
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.validaAte).toEqual(new Date('2027-02-27T00:00:00Z'))
  })

  it('cancelamento só registra o estado: o que já foi pago continua valendo e as vagas não mudam', async () => {
    const cenario = await comAssinatura()
    const antes = cenario.repositorios.barbearias.itens[0]!.assinatura!
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { status: 'cancelled' }))
    await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })
    const depois = cenario.repositorios.barbearias.itens[0]!.assinatura!
    expect(depois).toMatchObject({ validaAte: antes.validaAte, funcionariosPermitidos: 1, mercadoPago: { preapprovalId: 'pre-1', status: 'cancelled' } })
    expect((await consultar(cenario)).assinatura?.renovacaoAutomatica).toBe(false)
  })

  it('ignora (200) aviso de outro tipo, id estranho, assinatura de outro sistema e referência de barbearia que não existe', async () => {
    const cenario = await comAssinatura()
    const antes = structuredClone(cenario.repositorios.barbearias.itens[0]!.assinatura)
    cenario.mercadoPago.assinaturas.set('de-fora', assinaturaRemota('de-fora', 3, { externalReference: 'pedido-123' }))
    cenario.mercadoPago.assinaturas.set('sem-barbearia', assinaturaRemota('sem-barbearia', 3, { externalReference: 'fantasma:3' }))
    for (const corpo of [{ type: 'payment', data: { id: 'pre-1' } }, { type: 'subscription_preapproval', data: { id: '../../x' } }, { type: 'subscription_preapproval', data: { id: 'de-fora' } }, { type: 'subscription_preapproval', data: { id: 'sem-barbearia' } }, { type: 'subscription_preapproval' }, {}]) {
      expect((await avisar(cenario, corpo)).status).toBe(200)
    }
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura).toEqual(antes)
  })

  it('ativa pela referência, sem navegador: quem pagou e fechou a aba ganha o plano', async () => {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 2))
    expect((await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })).status).toBe(200)
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura).toMatchObject({ funcionariosPermitidos: 2, validaAte: new Date('2026-12-28T00:00:00Z'), mercadoPago: { preapprovalId: 'pre-1', status: 'authorized' } })
  })

  it('webhook repetido não muda o resultado', async () => {
    const cenario = await comAssinatura()
    await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })
    const depoisDoPrimeiro = structuredClone(cenario.repositorios.barbearias.itens[0]!.assinatura)
    await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura).toEqual(depoisDoPrimeiro)
    expect(cenario.mercadoPago.canceladas).toEqual([])
  })

  it('o aviso atrasado da assinatura trocada não desfaz a troca', async () => {
    const cenario = await comAssinatura()
    cenario.mercadoPago.assinaturas.set('pre-2', assinaturaRemota('pre-2', 3, { iniciadaEm: new Date('2026-12-05T13:00:00Z') }))
    await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-2' } })
    expect(cenario.mercadoPago.canceladas).toEqual(['pre-1'])
    await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura).toMatchObject({ funcionariosPermitidos: 3, mercadoPago: { preapprovalId: 'pre-2' } })
    expect(cenario.mercadoPago.canceladas).toEqual(['pre-1'])
  })

  it('sem token do Mercado Pago responde 503 para ele tentar de novo depois', async () => {
    const cenario = await montar(0, false)
    expect((await avisar(cenario, { type: 'subscription_preapproval', data: { id: 'pre-1' } })).status).toBe(503)
  })
})

describe('iniciar assinatura', () => {
  const iniciar = (cenario: Cenario, funcionarios: unknown, cabecalhos: Record<string, string> = {}) =>
    cenario.aplicacao(enviar('POST', '/painel/assinatura/iniciar', { funcionarios }, { ...cenario.cookie, ...cabecalhos }))
  const vincularPre1 = async (cenario: Cenario, funcionarios: number) => {
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', funcionarios))
    await cenario.aplicacao(enviar('POST', '/painel/assinatura/vinculo', { preapprovalId: 'pre-1' }, cenario.cookie))
  }

  it('cria a assinatura da barbearia com referência, valor, e-mail do admin e retorno no host dela', async () => {
    const cenario = await montar(0)
    const resposta = await iniciar(cenario, 1, { 'x-forwarded-proto': 'https' })
    expect(resposta.status).toBe(201)
    expect(((await resposta.json()) as IniciarAssinaturaRespostaDto).checkoutUrl).toBe('https://mp.exemplo/checkout?nova-1')
    expect(cenario.mercadoPago.criadas).toEqual([{ titulo: 'Equipe - 2 usuários', valorCentavos: 2290, externalReference: 'casa:1', backUrl: 'https://localhost/painel/assinatura/retorno', payerEmail: 'dono@casa.com' }])
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.mercadoPago).toBeUndefined()
  })

  it('MERCADOPAGO_BACK_URL_BASE troca a origem do retorno (desenvolvimento com túnel https)', async () => {
    const cenario = await montar(0, true, 'https://tunel.exemplo')
    await iniciar(cenario, 0)
    expect(cenario.mercadoPago.criadas[0]!.backUrl).toBe('https://tunel.exemplo/painel/assinatura/retorno')
  })

  it('o tenant da referência vem da sessão, nunca do corpo', async () => {
    const cenario = await montar(0)
    await cenario.aplicacao(enviar('POST', '/painel/assinatura/iniciar', { funcionarios: 0, tenant: 'outra' }, cenario.cookie))
    expect(cenario.mercadoPago.criadas[0]!.externalReference).toBe('casa:0')
  })

  it('recusa plano inexistente, sem sessão, sem ser admin e sem token do Mercado Pago', async () => {
    const cenario = await montar(0)
    expect((await iniciar(cenario, 7)).status).toBe(400)
    expect((await iniciar(cenario, '1')).status).toBe(400)
    expect((await cenario.aplicacao(enviar('POST', '/painel/assinatura/iniciar', { funcionarios: 1 }))).status).toBe(401)
    expect((await iniciar(await montar(0, false), 1)).status).toBe(503)
    cenario.repositorios.equipe.itens[0]!.papel = 'MANAGER'
    expect((await iniciar(cenario, 1)).status).toBe(403)
    expect(cenario.mercadoPago.criadas).toEqual([])
  })

  it('não deixa escolher plano com menos vagas que os funcionários ativos', async () => {
    const cenario = await montar(2)
    await incluir(cenario, novoMembro('a@casa.com'))
    const resposta = await iniciar(cenario, 0)
    expect(resposta.status).toBe(409)
    expect(((await resposta.json()) as { erro: { codigo: string } }).erro.codigo).toBe('FUNCIONARIOS_ACIMA_DO_PLANO')
    expect(cenario.mercadoPago.criadas).toEqual([])
  })

  it('quem já assina troca de plano na mesma assinatura: vagas na hora, sem checkout novo nem cobrança dupla', async () => {
    const cenario = await montar(0)
    await vincularPre1(cenario, 0)
    const resposta = await iniciar(cenario, 2)
    expect(((await resposta.json()) as IniciarAssinaturaRespostaDto).checkoutUrl).toBeNull()
    expect(cenario.mercadoPago.atualizadas).toEqual([{ id: 'pre-1', mudanca: { valorCentavos: 2790, externalReference: 'casa:2' } }])
    expect(cenario.mercadoPago.criadas).toEqual([])
    expect((await consultar(cenario)).assinatura).toMatchObject({ funcionariosPermitidos: 2, mensalidadeCentavos: 2790, renovacaoAutomatica: true })
  })

  it('o aviso seguinte do Mercado Pago não devolve as vagas antigas (vale o que foi gravado)', async () => {
    const cenario = await montar(0)
    await vincularPre1(cenario, 0)
    await iniciar(cenario, 2)
    await cenario.aplicacao(enviar('POST', '/mercadopago/webhook', { type: 'subscription_preapproval', data: { id: 'pre-1' } }))
    expect(cenario.repositorios.barbearias.itens[0]!.assinatura?.funcionariosPermitidos).toBe(2)
  })

  it('se o Mercado Pago recusa a atualização, cria outra assinatura e só cancela a antiga quando a nova for autorizada', async () => {
    const cenario = await montar(0)
    await vincularPre1(cenario, 0)
    cenario.mercadoPago.recusarAtualizacao = true
    const resposta = await iniciar(cenario, 3)
    expect(((await resposta.json()) as IniciarAssinaturaRespostaDto).checkoutUrl).toBe('https://mp.exemplo/checkout?nova-1')
    expect(cenario.mercadoPago.canceladas).toEqual([])
    expect((await consultar(cenario)).assinatura?.funcionariosPermitidos).toBe(0)
    cenario.mercadoPago.assinaturas.set('nova-1', assinaturaRemota('nova-1', 3, { iniciadaEm: new Date('2026-12-05T13:00:00Z') }))
    await cenario.aplicacao(enviar('POST', '/mercadopago/webhook', { type: 'subscription_preapproval', data: { id: 'nova-1' } }))
    expect(cenario.mercadoPago.canceladas).toEqual(['pre-1'])
    expect((await consultar(cenario)).assinatura?.funcionariosPermitidos).toBe(3)
  })
})

describe('conferência ao abrir a página', () => {
  async function comAssinaturaVencida(): Promise<Cenario> {
    const cenario = await montar(0)
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1))
    await cenario.aplicacao(enviar('POST', '/painel/assinatura/vinculo', { preapprovalId: 'pre-1' }, cenario.cookie))
    cenario.repositorios.barbearias.itens[0]!.assinatura!.validaAte = new Date('2026-01-01T00:00:00Z')
    cenario.mercadoPago.consultas = 0
    return cenario
  }

  it('prazo vencido consulta o Mercado Pago uma vez e renova o que o webhook perdeu', async () => {
    const cenario = await comAssinaturaVencida()
    cenario.mercadoPago.assinaturas.set('pre-1', assinaturaRemota('pre-1', 1, { proximoPagamento: new Date('2027-01-29T13:00:00Z') }))
    expect((await consultar(cenario)).assinatura?.validaAte).toBe('2027-01-28T00:00:00.000Z')
    expect(cenario.mercadoPago.consultas).toBe(1)
    await consultar(cenario)
    expect(cenario.mercadoPago.consultas).toBe(1)
  })

  it('quem está em dia nunca dispara consulta', async () => {
    const cenario = await comAssinaturaVencida()
    cenario.repositorios.barbearias.itens[0]!.assinatura!.validaAte = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
    await consultar(cenario)
    expect(cenario.mercadoPago.consultas).toBe(0)
  })

  it('se o Mercado Pago falha, a página abre mesmo assim', async () => {
    const cenario = await comAssinaturaVencida()
    cenario.mercadoPago.falharConsulta = true
    expect((await cenario.aplicacao(enviar('GET', '/painel/assinatura', undefined, cenario.cookie))).status).toBe(200)
  })
})

describe('vagas de funcionário', () => {
  it('recusa o funcionário além das vagas (409) e não conta o admin', async () => {
    const cenario = await montar(1)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(201)
    const recusa = await incluir(cenario, novoMembro('b@casa.com'))
    expect(recusa.status).toBe(409)
    expect(((await recusa.json()) as { erro: { codigo: string } }).erro.codigo).toBe('LIMITE_DE_FUNCIONARIOS')
    expect(cenario.repositorios.equipe.itens).toHaveLength(2)
  })

  it('membro inativo não ocupa vaga, mas reativar além do limite é recusado', async () => {
    const cenario = await montar(1)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(201)
    expect((await incluir(cenario, novoMembro('b@casa.com', { ativo: false }))).status).toBe(201)
    const equipe = (await (await cenario.aplicacao(enviar('GET', '/painel/equipe', undefined, cenario.cookie))).json()) as MembroAdminDto[]
    const inativo = equipe.find((m) => m.email === 'b@casa.com')!
    const reativar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${inativo.id}`, { ...novoMembro('b@casa.com'), email: undefined, senha: undefined }, cenario.cookie))
    expect(reativar.status).toBe(409)
  })

  it('editar quem já ocupa vaga nunca é barrado', async () => {
    const cenario = await montar(1)
    await incluir(cenario, novoMembro('a@casa.com'))
    const equipe = (await (await cenario.aplicacao(enviar('GET', '/painel/equipe', undefined, cenario.cookie))).json()) as MembroAdminDto[]
    const atual = equipe.find((m) => m.email === 'a@casa.com')!
    const editar = await cenario.aplicacao(enviar('PUT', `/painel/equipe/${atual.id}`, { ...novoMembro('a@casa.com', { nome: 'João Silva' }), email: undefined, senha: undefined }, cenario.cookie))
    expect(editar.status).toBe(200)
  })

  it('plano de 1 pessoa (0 funcionários) recusa qualquer funcionário e deixa só o admin', async () => {
    const cenario = await montar(0)
    expect((await incluir(cenario, novoMembro('a@casa.com'))).status).toBe(409)
    expect((await incluir(cenario, novoMembro('b@casa.com', { ativo: false }))).status).toBe(201)
    const dto = await consultar(cenario)
    expect(dto.assinatura).toMatchObject({ funcionariosPermitidos: 0, funcionariosAtivos: 0, mensalidadeCentavos: 1790 })
  })

  it('o plano Ilimitado não trava a equipe', async () => {
    const cenario = await montar(999)
    for (const email of ['a@casa.com', 'b@casa.com', 'c@casa.com', 'd@casa.com', 'e@casa.com']) expect((await incluir(cenario, novoMembro(email))).status).toBe(201)
  })

  it('sem vagas definidas (registro antigo) não há trava', async () => {
    const cenario = await montar()
    for (const email of ['a@casa.com', 'b@casa.com', 'c@casa.com']) expect((await incluir(cenario, novoMembro(email))).status).toBe(201)
  })
})
