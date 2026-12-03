import type { AssinaturaDoc, BarbeariaDoc } from '../../models/documentos.ts'
import type { RepositorioBarbearias } from '../contratos.ts'

/** Quanto uma barbearia lida fica na memória. Cobre só o que muda fora do BFF (script `tenant:dominio`, SQL direto): o que o BFF grava limpa o cache na hora. */
const VALIDADE_MS = 60_000

interface Entrada {
  barbearia: BarbeariaDoc
  expiraEm: number
}

/**
 * Guarda na memória as barbearias ativas lidas por host e por tenant: toda requisição pública resolve o tenant, e a barbearia
 * quase nunca muda. O BFF é um processo só, então toda gravação passa por aqui e limpa o cache. Só acerto é guardado: um host
 * ainda não cadastrado continua indo ao banco, para o Caddy conseguir o certificado assim que o domínio for criado.
 * Quem recebe a barbearia não pode alterá-la (o objeto é compartilhado entre as requisições).
 */
export class BarbeariasEmCache implements RepositorioBarbearias {
  private readonly interno: RepositorioBarbearias
  private readonly agora: () => number
  private readonly porTenant = new Map<string, Entrada>()
  private readonly porDominio = new Map<string, Entrada>()

  constructor(interno: RepositorioBarbearias, agora: () => number = Date.now) {
    this.interno = interno
    this.agora = agora
  }

  private async lembrar(mapa: Map<string, Entrada>, chave: string, buscar: () => Promise<BarbeariaDoc | null>): Promise<BarbeariaDoc | null> {
    const guardada = mapa.get(chave)
    if (guardada && guardada.expiraEm > this.agora()) return guardada.barbearia
    const barbearia = await buscar()
    if (barbearia) mapa.set(chave, { barbearia, expiraEm: this.agora() + VALIDADE_MS })
    else mapa.delete(chave)
    return barbearia
  }

  private async limpandoDepois<Resultado>(gravar: () => Promise<Resultado>): Promise<Resultado> {
    try {
      return await gravar()
    } finally {
      this.porTenant.clear()
      this.porDominio.clear()
    }
  }

  buscarAtiva(tenant: string): Promise<BarbeariaDoc | null> {
    return this.lembrar(this.porTenant, tenant, () => this.interno.buscarAtiva(tenant))
  }

  buscarAtivaPorDominio(dominio: string): Promise<BarbeariaDoc | null> {
    return this.lembrar(this.porDominio, dominio, () => this.interno.buscarAtivaPorDominio(dominio))
  }

  listarDaVitrine(): Promise<BarbeariaDoc[]> {
    return this.interno.listarDaVitrine()
  }

  buscarPorAssinaturaDoMercadoPago(preapprovalId: string): Promise<BarbeariaDoc | null> {
    return this.interno.buscarPorAssinaturaDoMercadoPago(preapprovalId)
  }

  criar(barbearia: BarbeariaDoc): Promise<void> {
    return this.limpandoDepois(() => this.interno.criar(barbearia))
  }

  adicionarDominio(tenant: string, dominio: string): Promise<boolean> {
    return this.limpandoDepois(() => this.interno.adicionarDominio(tenant, dominio))
  }

  gravarAssinatura(tenant: string, assinatura: AssinaturaDoc): Promise<boolean> {
    return this.limpandoDepois(() => this.interno.gravarAssinatura(tenant, assinatura))
  }

  gravarChavesVapidSeAusentes(tenant: string, publica: string, privadaCifrada: string): Promise<boolean> {
    return this.limpandoDepois(() => this.interno.gravarChavesVapidSeAusentes(tenant, publica, privadaCifrada))
  }
}
