/** Quanto uma leitura do painel vale na memória: o bastante para ir de uma tela a outra sem repetir o pedido, curto para outro aparelho não demorar a aparecer. */
const VALIDADE_MS = 30_000

interface Entrada {
  expiraEm: number
  valor: Promise<unknown>
}

/**
 * Guarda na memória do navegador as leituras que várias telas do painel repetem (equipe, configuração, catálogo): quem pede o que
 * já está guardado, ou já a caminho, recebe a mesma resposta sem novo pedido. Falha nunca é guardada. Gravação e troca de usuário
 * chamam `esquecer`: o que foi lido antes não vale mais.
 */
export class LeiturasDoPainel {
  private readonly agora: () => number
  private entradas = new Map<string, Entrada>()

  constructor(agora: () => number = Date.now) {
    this.agora = agora
  }

  ler<Valor>(chave: string, buscar: () => Promise<Valor>): Promise<Valor> {
    const guardada = this.entradas.get(chave)
    if (guardada && guardada.expiraEm > this.agora()) return guardada.valor as Promise<Valor>
    const entradas = this.entradas
    const valor = buscar()
    const entrada: Entrada = { expiraEm: this.agora() + VALIDADE_MS, valor }
    entradas.set(chave, entrada)
    // Falhou: sai (se ainda é esta entrada) para o próximo pedido tentar de novo. `entradas` é o mapa de agora: `esquecer` troca o mapa.
    valor.catch(() => {
      if (entradas.get(chave) === entrada) entradas.delete(chave)
    })
    return valor
  }

  /** Descarta tudo. Leituras já em andamento terminam para quem as pediu, mas não ficam guardadas. */
  esquecer(): void {
    this.entradas = new Map()
  }
}

export const leiturasDoPainel = new LeiturasDoPainel()

/** Faz a gravação e, dê certo ou não, esquece as leituras: depois dela o que estava guardado pode estar velho. */
export async function gravarEsquecendoLeituras<Resposta>(gravar: () => Promise<Resposta>): Promise<Resposta> {
  try {
    return await gravar()
  } finally {
    leiturasDoPainel.esquecer()
  }
}
