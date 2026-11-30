import type { IncomingMessage } from 'node:http'

/**
 * Limite de requisições por IP, em memória (janela fixa). Vale por processo: a VM roda um só, então basta.
 * Cada "balde" (ex.: login) tem a própria contagem, para o login não consumir a cota de leitura e vice-versa.
 */

export interface RegraDeLimite {
  limite: number
  janelaMs: number
}

export interface ResultadoDoLimite {
  permitido: boolean
  /** Segundos até a janela reabrir (só faz sentido quando bloqueado). */
  esperarSegundos: number
}

interface Contagem {
  total: number
  expiraEm: number
}

const LIMITE_DE_CHAVES = 50_000

export class Limitador {
  private readonly contagens = new Map<string, Contagem>()

  private readonly agora: () => number

  constructor(agora: () => number = Date.now) {
    this.agora = agora
  }

  consumir(balde: string, ip: string, regra: RegraDeLimite): ResultadoDoLimite {
    const chave = `${balde}|${ip}`
    const agora = this.agora()
    const atual = this.contagens.get(chave)
    const contagem = atual && atual.expiraEm > agora ? atual : this.abrirJanela(chave, agora, regra)
    contagem.total += 1
    const esperarSegundos = Math.max(1, Math.ceil((contagem.expiraEm - agora) / 1000))
    return { permitido: contagem.total <= regra.limite, esperarSegundos }
  }

  private abrirJanela(chave: string, agora: number, regra: RegraDeLimite): Contagem {
    if (this.contagens.size >= LIMITE_DE_CHAVES) this.limparExpiradas(agora)
    const contagem = { total: 0, expiraEm: agora + regra.janelaMs }
    this.contagens.set(chave, contagem)
    return contagem
  }

  /** Evita crescer sem fim sob ataque com muitos IPs. Se mesmo assim lotar, zera: é melhor que cair por falta de memória. */
  private limparExpiradas(agora: number): void {
    for (const [chave, contagem] of this.contagens) if (contagem.expiraEm <= agora) this.contagens.delete(chave)
    if (this.contagens.size >= LIMITE_DE_CHAVES) this.contagens.clear()
  }
}

const MINUTO = 60_000
const REGRA_GERAL: RegraDeLimite = { limite: 300, janelaMs: MINUTO }
const REGRA_DE_ESCRITA: RegraDeLimite = { limite: 60, janelaMs: MINUTO }
const REGRA_DE_LOGIN: RegraDeLimite = { limite: 10, janelaMs: MINUTO }
const CAMINHOS_DE_LOGIN = new Set(['/api/auth/google', '/api/cliente/entrar'])

/** Escolhe o balde pelo método e caminho. O webhook do Mercado Pago cai na regra de escrita, que é folgada para o volume dele. */
export function escolherRegra(metodo: string, caminho: string): { balde: string; regra: RegraDeLimite } {
  const sem = caminho.replace(/\/+$/, '')
  if (CAMINHOS_DE_LOGIN.has(sem)) return { balde: 'login', regra: REGRA_DE_LOGIN }
  if (metodo !== 'GET' && metodo !== 'HEAD') return { balde: 'escrita', regra: REGRA_DE_ESCRITA }
  return { balde: 'geral', regra: REGRA_GERAL }
}

/**
 * IP do visitante. O Caddy acrescenta o IP real ao fim do `X-Forwarded-For`; o que veio antes pode ser forjado,
 * então vale só o último item. Sem o cabeçalho (acesso direto, dev), usa o endereço do socket.
 */
export function ipDoCliente(entrada: IncomingMessage): string {
  const encaminhado = entrada.headers['x-forwarded-for']
  const lista = (Array.isArray(encaminhado) ? encaminhado.join(',') : encaminhado ?? '').split(',')
  const ultimo = lista[lista.length - 1]?.trim()
  return ultimo || entrada.socket.remoteAddress || 'desconhecido'
}
