/** `site`: o que o cliente vê da barbearia (catálogo, aparência, equipe). `agenda`: o que depende dos agendamentos (horários livres). `estatisticas`: números do painel, que só mudam por gravação do painel (concluir, editar). */
export type GrupoDeLeitura = 'site' | 'agenda' | 'estatisticas'

/** Teto de leituras guardadas por barbearia: a chave de `/horarios` vem do navegador (duração, barbeiro), e ninguém deve encher a memória variando-a. */
const MAXIMO_POR_TENANT = 200

interface Entrada {
  grupo: GrupoDeLeitura
  expiraEm: number
  valor: Promise<unknown>
}

/**
 * Guarda na memória o resultado de leituras públicas que todo cliente de uma barbearia pede igual. Cada barbearia tem o seu espaço:
 * o que uma guarda ou invalida nunca toca a outra. Quem chega com a mesma leitura em andamento espera por ela (uma consulta ao
 * banco para 300 pedidos), e erro nunca é guardado. O BFF é um processo só, então invalidar aqui vale para todos os pedidos.
 */
export class CacheDeLeituras {
  private readonly agora: () => number
  private readonly porTenant = new Map<string, Map<string, Entrada>>()

  constructor(agora: () => number = Date.now) {
    this.agora = agora
  }

  obter<Valor>(tenant: string, grupo: GrupoDeLeitura, chave: string, validadeMs: number, buscar: () => Promise<Valor>): Promise<Valor> {
    const leituras = this.leiturasDe(tenant)
    const guardada = leituras.get(chave)
    if (guardada && guardada.expiraEm > this.agora()) return guardada.valor as Promise<Valor>
    const valor = buscar()
    const entrada: Entrada = { grupo, expiraEm: this.agora() + validadeMs, valor }
    this.guardar(leituras, chave, entrada)
    // Falhou: sai do cache (se ainda é esta entrada) para o próximo pedido tentar de novo. Quem já esperava recebe o erro.
    valor.catch(() => {
      if (leituras.get(chave) === entrada) leituras.delete(chave)
    })
    return valor
  }

  /** A barbearia mudou algo: esquece o que guardou (de um grupo, ou de todos). Leituras em andamento terminam, mas não ficam guardadas. */
  invalidar(tenant: string, grupo?: GrupoDeLeitura): void {
    const leituras = this.porTenant.get(tenant)
    if (!leituras) return
    for (const [chave, entrada] of leituras) if (grupo === undefined || entrada.grupo === grupo) leituras.delete(chave)
  }

  private leiturasDe(tenant: string): Map<string, Entrada> {
    const existentes = this.porTenant.get(tenant)
    if (existentes) return existentes
    const novas = new Map<string, Entrada>()
    this.porTenant.set(tenant, novas)
    return novas
  }

  private guardar(leituras: Map<string, Entrada>, chave: string, entrada: Entrada): void {
    leituras.delete(chave)
    leituras.set(chave, entrada)
    if (leituras.size <= MAXIMO_POR_TENANT) return
    const agora = this.agora()
    for (const [outra, existente] of leituras) if (existente.expiraEm <= agora) leituras.delete(outra)
    // Ainda cheio: sai a mais antiga (o `Map` mantém a ordem de inserção).
    const maisAntiga = leituras.keys().next().value
    if (leituras.size > MAXIMO_POR_TENANT && maisAntiga !== undefined) leituras.delete(maisAntiga)
  }
}
