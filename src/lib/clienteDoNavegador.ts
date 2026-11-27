import type { StorageService } from '@/services/storageService.ts'

export const CHAVE_ID_DO_NAVEGADOR = 'app:cliente:v1'
export const CHAVE_CONTATO = 'app:contato:v1'

const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** UUID v4. `crypto.randomUUID` só existe em contexto seguro (HTTPS/localhost); `getRandomValues` funciona também em HTTP pelo IP da rede. */
function gerarUuid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * ID deste navegador (UUID aleatório), o segredo que dá acesso aos próprios agendamentos (docs/explore.md, 2.6).
 * Gera e guarda na primeira vez; se o valor guardado estiver fora do formato, gera outro. Some se o cliente limpar os dados.
 * `gerar` entra por parâmetro para o teste fixar o valor.
 */
export function obterIdDoNavegador(storage: StorageService, gerar: () => string = gerarUuid): string {
  const guardado = storage.ler(CHAVE_ID_DO_NAVEGADOR)
  if (guardado !== null && FORMATO_UUID.test(guardado)) return guardado
  const novo = gerar()
  storage.gravar(CHAVE_ID_DO_NAVEGADOR, novo)
  return novo
}

/** Nome e telefone digitados da última vez, para não pedir de novo. O telefone fica só com dígitos. */
export interface ContatoDoCliente {
  nome: string
  telefone: string
}

export function lerContato(storage: StorageService): ContatoDoCliente | null {
  const texto = storage.ler(CHAVE_CONTATO)
  if (texto === null) return null
  try {
    const contato = JSON.parse(texto) as Partial<ContatoDoCliente> | null
    return typeof contato?.nome === 'string' && typeof contato.telefone === 'string' ? { nome: contato.nome, telefone: contato.telefone } : null
  } catch {
    return null
  }
}

export function gravarContato(storage: StorageService, contato: ContatoDoCliente): void {
  storage.gravar(CHAVE_CONTATO, JSON.stringify(contato))
}
