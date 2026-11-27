import type { ErroApiDto } from '../../shared/contracts.ts'

/** Erro devolvido pela API ou falha de rede (`status` 0). `codigo` é estável; `message` pode ser mostrada ao usuário. */
export class ErroDeApi extends Error {
  readonly status: number
  readonly codigo: string

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem)
    this.name = 'ErroDeApi'
    this.status = status
    this.codigo = codigo
  }
}

export interface OpcoesDeChamada {
  metodo?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  corpo?: unknown
  /** ID do navegador (`x-cliente-id`): o segredo do cliente sem login. */
  clienteId?: string
}

export interface ClienteApi {
  chamar<Resposta>(caminho: string, opcoes?: OpcoesDeChamada): Promise<Resposta>
}

type Buscar = (entrada: string, inicio: RequestInit) => Promise<Response>

const ERRO_SEM_CONEXAO = new ErroDeApi(0, 'SEM_CONEXAO', 'Sem conexão com o servidor. Verifique a internet e tente de novo.')

function ehErroApi(corpo: unknown): corpo is ErroApiDto {
  if (typeof corpo !== 'object' || corpo === null || !('erro' in corpo)) return false
  const { erro } = corpo as { erro: unknown }
  return typeof erro === 'object' && erro !== null && 'codigo' in erro && 'mensagem' in erro
}

async function lerErro(resposta: Response): Promise<ErroDeApi> {
  const corpo: unknown = await resposta.json().catch(() => null)
  if (ehErroApi(corpo)) return new ErroDeApi(resposta.status, corpo.erro.codigo, corpo.erro.mensagem)
  return new ErroDeApi(resposta.status, 'ERRO_DESCONHECIDO', `Erro inesperado do servidor (status ${resposta.status}).`)
}

function montarInicio(tenant: string, opcoes: OpcoesDeChamada): RequestInit {
  const cabecalhos: Record<string, string> = { accept: 'application/json' }
  if (tenant) cabecalhos['x-tenant-id'] = tenant
  if (opcoes.clienteId) cabecalhos['x-cliente-id'] = opcoes.clienteId
  if (opcoes.corpo !== undefined) cabecalhos['content-type'] = 'application/json'
  return { method: opcoes.metodo ?? 'GET', headers: cabecalhos, credentials: 'same-origin', body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo) }
}

/**
 * Cliente da API do BFF. Em produção o tenant é o host (o servidor decide); só no desenvolvimento local, onde o host não diz nada,
 * vai o cabeçalho `x-tenant-id`. A sessão fica no cookie HttpOnly (o navegador cuida dele).
 * Exemplo: `const sessao = await clienteApi.chamar<SessaoDto>('/auth/sessao')`.
 */
export function criarClienteApi(buscar: Buscar, tenant: string): ClienteApi {
  return {
    async chamar<Resposta>(caminho: string, opcoes: OpcoesDeChamada = {}): Promise<Resposta> {
      const resposta = await buscar(`/api${caminho}`, montarInicio(tenant, opcoes)).catch(() => {
        throw ERRO_SEM_CONEXAO
      })
      if (!resposta.ok) throw await lerErro(resposta)
      return (await resposta.json()) as Resposta
    },
  }
}

const TENANT_DE_DESENVOLVIMENTO = import.meta.env.DEV ? (import.meta.env.VITE_TENANT_ID ?? '') : ''

export const clienteApi: ClienteApi = criarClienteApi((entrada, inicio) => fetch(entrada, inicio), TENANT_DE_DESENVOLVIMENTO)
