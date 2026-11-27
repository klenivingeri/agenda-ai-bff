import { ObjectId, type Db } from 'mongodb'
import type { StatusAgendamento } from '../shared/contracts.ts'
import { lerAmbiente } from '../api/_lib/ambiente.ts'
import type { AgendamentoDoc, ClienteDoc, MembroEquipeDoc, ServicoDoc, ServicoReservadoDoc } from '../api/_lib/models/documentos.ts'
import { cifrar } from '../api/_lib/services/cifra.ts'
import { dataLocalDe, instanteDeHoraLocal, somarDias } from '../api/_lib/services/disponibilidade/tempoLocal.ts'
import { lerOpcoes } from './argumentos.ts'
import { comBanco, terminarComErro } from './banco.ts'

// Uso: npm run agendamentos:demo -- --tenant <id> [--quantidade 150] [--hoje 21] [--remover true]
// Cria clientes falsos ("demo-cliente-N") e agendamentos falsos (código "DEMO...") para os barbeiros ativos da equipe:
//  - `--quantidade` atendimentos CONCLUÍDOS espalhados pelo passado (estatísticas);
//  - `--hoje` agendamentos abertos espalhados entre hoje e os 6 dias seguintes (agenda, grade e pendências).
// Cada barbeiro só tem um agendamento por vez, como na API. `--remover true` apaga só o que o script criou.
const PREFIXO = 'DEMO'
const PREFIXO_CLIENTE = 'demo-cliente-'
const DIAS_PARA_TRAS = 300
const DIAS_A_FRENTE = 7
const EXPEDIENTE = { inicio: 9 * 60, fim: 18 * 60 }
const PASSO_MIN = 30
const TENTATIVAS_DE_ENCAIXE = 40
const NOMES = ['Ana Souza', 'Bruno Lima', 'Carlos Mendes', 'Daniel Rocha', 'Eduardo Alves', 'Felipe Costa', 'Gabriel Nunes', 'Henrique Dias', 'Igor Martins', 'João Pereira', 'Lucas Ribeiro', 'Mateus Gomes']

interface Intervalo {
  inicio: number
  fim: number
}

interface Contexto {
  tenant: string
  servicos: readonly ServicoDoc[]
  barbeiros: readonly MembroEquipeDoc[]
  clientes: readonly ClienteDoc[]
  fuso: string
  agora: Date
  aleatorio: () => number
  /** Minutos já ocupados por barbeiro e dia: "barbeiroId|AAAA-MM-DD". */
  ocupado: Map<string, Intervalo[]>
}

/** Gerador pseudoaleatório fixo (mulberry32): rodar de novo dá os mesmos dados, e o teste visual é repetível. */
function sortear(semente: number): () => number {
  let estado = semente
  return () => {
    estado = (estado + 0x6d2b79f5) | 0
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const escolher = <T>(itens: readonly T[], aleatorio: () => number): T => itens[Math.floor(aleatorio() * itens.length)] as T

/** Os primeiros serviços do catálogo saem mais: sorteio com peso decrescente. */
function escolherServico(servicos: readonly ServicoDoc[], aleatorio: () => number): ServicoDoc {
  const pesos = servicos.map((_, indice) => 1 / (indice + 1))
  let ponto = aleatorio() * pesos.reduce((soma, peso) => soma + peso, 0)
  const indice = pesos.findIndex((peso) => (ponto -= peso) <= 0)
  return servicos[indice === -1 ? 0 : indice] as ServicoDoc
}

/** Um quarto dos agendamentos leva dois serviços. */
function sortearServicos({ servicos, aleatorio }: Contexto): ServicoReservadoDoc[] {
  const escolhidos = Array.from({ length: aleatorio() < 0.25 ? 2 : 1 }, () => escolherServico(servicos, aleatorio))
  return escolhidos.map((s) => ({ servicoId: s._id, nome: s.nome, preco: s.preco, duracaoMin: s.duracaoBaseMin, respostas: [] }))
}

/** Telefones falsos distintos; a cada quarto cliente, o contato ainda não foi confirmado (gera AWAITING_CONTACT). */
function montarClientes(tenant: string, chave: string): ClienteDoc[] {
  const criadoEm = new Date()
  return NOMES.map((nome, indice) => ({
    _id: new ObjectId(), tenant, clienteId: `${PREFIXO_CLIENTE}${indice + 1}`, nome, telefoneCifrado: cifrar(`5511988${100000 + indice}`, chave),
    contatoConfirmadoEm: indice % 4 === 0 ? null : criadoEm, contatoConfirmadoPor: null, criadoEm,
  }))
}

const sobrepoe = (a: Intervalo, b: Intervalo): boolean => a.inicio < b.fim && b.inicio < a.fim

/** Sorteia barbeiro e horário até achar um vago nesse dia; `null` se o dia está cheio (o agendamento é descartado). */
function encaixar(contexto: Contexto, dia: string, duracaoMin: number): { barbeiro: MembroEquipeDoc; inicioMin: number } | null {
  const passos = Math.max(0, Math.floor((EXPEDIENTE.fim - EXPEDIENTE.inicio - duracaoMin) / PASSO_MIN)) + 1
  for (let tentativa = 0; tentativa < TENTATIVAS_DE_ENCAIXE; tentativa++) {
    const barbeiro = escolher(contexto.barbeiros, contexto.aleatorio)
    const inicioMin = EXPEDIENTE.inicio + Math.floor(contexto.aleatorio() * passos) * PASSO_MIN
    const intervalo = { inicio: inicioMin, fim: inicioMin + duracaoMin }
    const chave = `${barbeiro._id.toHexString()}|${dia}`
    const ocupados = contexto.ocupado.get(chave) ?? []
    if (ocupados.some((outro) => sobrepoe(outro, intervalo))) continue
    contexto.ocupado.set(chave, [...ocupados, intervalo])
    return { barbeiro, inicioMin }
  }
  return null
}

function statusDe(cliente: ClienteDoc, noPassado: boolean, aleatorio: () => number): StatusAgendamento {
  if (noPassado) return 'COMPLETED'
  if (cliente.contatoConfirmadoEm === null) return 'AWAITING_CONTACT'
  return aleatorio() < 0.2 ? 'PENDING_APPROVAL' : 'CONFIRMED'
}

/** `dia` é "AAAA-MM-DD" no fuso da barbearia; passado vira concluído, o resto fica aberto conforme o contato do cliente. */
function montarAgendamento(contexto: Contexto, numero: number, dia: string, noPassado: boolean): AgendamentoDoc | null {
  const reservados = sortearServicos(contexto)
  const duracaoMin = reservados.reduce((soma, s) => soma + s.duracaoMin, 0)
  const lugar = encaixar(contexto, dia, duracaoMin)
  if (!lugar) return null
  const cliente = escolher(contexto.clientes, contexto.aleatorio)
  const inicio = new Date(instanteDeHoraLocal(dia, lugar.inicioMin, contexto.fuso))
  const bloco = { pessoa: cliente.nome, barbeiroId: lugar.barbeiro._id, inicio, fim: new Date(inicio.getTime() + duracaoMin * 60_000), servicos: reservados }
  const preco = reservados.reduce((soma, s) => soma + s.preco, 0)
  const status = statusDe(cliente, noPassado, contexto.aleatorio)
  return { _id: new ObjectId(), tenant: contexto.tenant, codigo: `${PREFIXO}${String(numero).padStart(4, '0')}`, clienteId: cliente.clienteId, status, blocos: [bloco], duracaoMin, preco, criadoEm: noPassado ? inicio : contexto.agora }
}

/** Dia de cada agendamento: os concluídos sorteados no passado; os abertos em rodízio de hoje até os 6 dias seguintes. */
function diaDe(contexto: Contexto, hoje: string, indice: number, quantidade: number): string {
  if (indice < quantidade) return somarDias(hoje, -Math.floor(contexto.aleatorio() * DIAS_PARA_TRAS) - 1)
  return somarDias(hoje, (indice - quantidade) % DIAS_A_FRENTE)
}

async function carregar(db: Db, tenant: string): Promise<{ servicos: ServicoDoc[]; barbeiros: MembroEquipeDoc[]; fuso: string }> {
  const servicos = await db.collection<ServicoDoc>('servicos').find({ tenant, ativo: true }).sort({ _id: 1 }).toArray()
  if (servicos.length === 0) throw new Error(`Tenant ${JSON.stringify(tenant)} sem serviço ativo. Crie serviços no painel antes de semear.`)
  const barbeiros = await db.collection<MembroEquipeDoc>('equipe').find({ tenant, ativo: true, atende: true }).sort({ nome: 1 }).toArray()
  if (barbeiros.length === 0) throw new Error(`Tenant ${JSON.stringify(tenant)} sem barbeiro ativo que atende. Cadastre a equipe no painel antes de semear.`)
  const configuracao = await db.collection<{ tenant: string; fusoHorario: string }>('configuracoes').findOne({ tenant })
  if (!configuracao) throw new Error(`Tenant ${JSON.stringify(tenant)} sem configuração. Esperado: um tenant criado com tenant:criar.`)
  return { servicos, barbeiros, fuso: configuracao.fusoHorario }
}

async function remover(db: Db, tenant: string): Promise<number> {
  await db.collection<ClienteDoc>('clientes').deleteMany({ tenant, clienteId: { $regex: `^${PREFIXO_CLIENTE}` } })
  const resultado = await db.collection<AgendamentoDoc>('agendamentos').deleteMany({ tenant, codigo: { $regex: `^${PREFIXO}` } })
  return resultado.deletedCount
}

async function semear(db: Db, tenant: string, quantidade: number, deHoje: number): Promise<number> {
  const chave = lerAmbiente(process.env).dataEncryptionKey
  if (!chave) throw new Error('DATA_ENCRYPTION_KEY ausente (recebido: ausente). Esperado: 32 bytes em hex no .env, para cifrar o telefone dos clientes falsos.')
  const { servicos, barbeiros, fuso } = await carregar(db, tenant)
  const clientes = montarClientes(tenant, chave)
  const contexto: Contexto = { tenant, servicos, barbeiros, clientes, fuso, agora: new Date(), aleatorio: sortear(42), ocupado: new Map() }
  const hoje = dataLocalDe(Date.now(), fuso)
  const total = quantidade + deHoje
  const documentos = Array.from({ length: total }, (_, indice) => montarAgendamento(contexto, indice + 1, diaDe(contexto, hoje, indice, quantidade), indice < quantidade)).filter((item) => item !== null)
  await remover(db, tenant)
  await db.collection<ClienteDoc>('clientes').insertMany(clientes)
  await db.collection<AgendamentoDoc>('agendamentos').insertMany(documentos)
  return documentos.length
}

const { tenant, quantidade, hoje: hojeTexto, remover: apagar } = lerOpcoes(['tenant', 'quantidade', 'hoje', 'remover'], ['tenant'])
const total = Number(quantidade ?? 150)
const deHoje = Number(hojeTexto ?? 21)
if (!Number.isInteger(total) || total < 1 || total > 2000) terminarComErro(new Error(`--quantidade deve ser inteiro de 1 a 2000 (recebido: ${JSON.stringify(quantidade)}).`))
if (!Number.isInteger(deHoje) || deHoje < 0 || deHoje > 50) terminarComErro(new Error(`--hoje deve ser inteiro de 0 a 50 (recebido: ${JSON.stringify(hojeTexto)}).`))

comBanco((db) => (apagar === 'true' ? remover(db, tenant ?? '') : semear(db, tenant ?? '', total, deHoje)))
  .then((feitos) => console.log(apagar === 'true' ? `${feitos} agendamentos demo removidos.` : `${feitos} agendamentos demo criados (${NOMES.length} clientes falsos).`))
  .catch(terminarComErro)
