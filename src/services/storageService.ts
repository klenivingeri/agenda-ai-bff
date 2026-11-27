/**
 * Toda persistência local do navegador passa por aqui (regra do AGENTS.md): componentes e hooks
 * nunca tocam em `localStorage` direto. Serve só ao que é do aparelho: o ID do cliente sem cadastro,
 * o rascunho do agendamento e preferências como o tema.
 */
export interface StorageService {
  ler(chave: string): string | null
  gravar(chave: string, valor: string): void
  remover(chave: string): void
}

/** O pedaço do `Storage` do navegador de que precisamos, para trocar por um fake nos testes. */
export interface ArmazenamentoBruto {
  getItem(chave: string): string | null
  setItem(chave: string, valor: string): void
  removeItem(chave: string): void
}

/**
 * Usa o `localStorage`, mas nunca derruba a tela por causa dele: em janela anônima, com o armazenamento
 * cheio ou bloqueado, o navegador lança erro. Nesses casos lemos `null` e a gravação é ignorada.
 */
export class BrowserStorageService implements StorageService {
  private readonly obterArmazenamento: () => ArmazenamentoBruto

  constructor(obterArmazenamento: () => ArmazenamentoBruto = () => window.localStorage) {
    this.obterArmazenamento = obterArmazenamento
  }

  ler(chave: string): string | null {
    try {
      return this.obterArmazenamento().getItem(chave)
    } catch {
      return null
    }
  }

  gravar(chave: string, valor: string): void {
    try {
      this.obterArmazenamento().setItem(chave, valor)
    } catch {
      // Sem armazenamento disponível: o app segue funcionando, só não lembra desta preferência.
    }
  }

  remover(chave: string): void {
    try {
      this.obterArmazenamento().removeItem(chave)
    } catch {
      // Mesmo motivo de `gravar`.
    }
  }
}

export const storage: StorageService = new BrowserStorageService()

/** Dura só enquanto a aba está aberta: serve ao que não deve repetir na mesma sessão (ex.: o aviso ao entrar no site). */
export const sessaoStorage: StorageService = new BrowserStorageService(() => window.sessionStorage)
