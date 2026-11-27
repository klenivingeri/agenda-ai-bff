/**
 * Fachada fina do Google Identity Services (AGENTS.md: biblioteca de terceiros atrás de interface própria).
 * O script do Google só é baixado quando a tela de entrar abre. O ID do cliente vem do site da barbearia (`integracoes.googleClientId`);
 * vazio significa login indisponível.
 */

export const loginGoogleDisponivel = (clientId: string): boolean => clientId !== ''

const ENDERECO_DO_SCRIPT = 'https://accounts.google.com/gsi/client'

interface OpcoesDoBotao {
  theme: 'outline' | 'filled_blue'
  size: 'large'
  text: 'continue_with'
  shape: 'pill'
  locale: 'pt-BR'
  width: number
}

interface GoogleGsi {
  accounts: {
    id: {
      initialize(configuracao: { client_id: string; callback: (resposta: { credential: string }) => void }): void
      renderButton(elemento: HTMLElement, opcoes: OpcoesDoBotao): void
    }
  }
}

const google = (): GoogleGsi | undefined => (window as unknown as { google?: GoogleGsi }).google

let carregamento: Promise<GoogleGsi> | null = null

function baixarScript(): Promise<GoogleGsi> {
  return new Promise((resolver, rejeitar) => {
    const script = document.createElement('script')
    script.src = ENDERECO_DO_SCRIPT
    script.async = true
    script.onload = () => {
      const carregado = google()
      if (carregado) resolver(carregado)
      else rejeitar(new Error('O script do Google carregou, mas não expôs `google.accounts`.'))
    }
    script.onerror = () => rejeitar(new Error('Não foi possível carregar o login do Google. Verifique a internet.'))
    document.head.append(script)
  })
}

function carregarGoogle(): Promise<GoogleGsi> {
  const pronto = google()
  if (pronto) return Promise.resolve(pronto)
  carregamento ??= baixarScript().catch((erro: Error) => {
    carregamento = null
    throw erro
  })
  return carregamento
}

/** Desenha o botão oficial do Google em `elemento`. `aoReceber` recebe a credencial (ID token) que o BFF valida. */
export async function desenharBotaoDoGoogle(elemento: HTMLElement, clientId: string, largura: number, aoReceber: (credencial: string) => void): Promise<void> {
  const { accounts } = await carregarGoogle()
  accounts.id.initialize({ client_id: clientId, callback: (resposta) => aoReceber(resposta.credential) })
  accounts.id.renderButton(elemento, { theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', locale: 'pt-BR', width: largura })
}
