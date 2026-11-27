/** Nome mostrado quando o host não é de nenhuma barbearia (ou enquanto ainda não se sabe qual é). */
export const NOME_PADRAO_DO_APP = 'Agendamento'

const PREFIXO_DOS_ARQUIVOS = '/api/site/marca'

const ICONES = [
  { arquivo: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { arquivo: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { arquivo: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  { arquivo: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
] as const

/**
 * Manifest do app instalável (PWA) da barbearia. Os ícones apontam para a rota que escolhe o arquivo pelo host, então o
 * mesmo `index.html` serve todas as barbearias. Sem nome, vale o padrão neutro.
 */
export function montarManifest(nome: string | null): Record<string, unknown> {
  const nomeDoApp = nome?.trim() || NOME_PADRAO_DO_APP
  return {
    name: nomeDoApp,
    short_name: nomeDoApp,
    description: 'Escolha os serviços e agende o seu horário.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: ICONES.map(({ arquivo, ...restante }) => ({ src: `${PREFIXO_DOS_ARQUIVOS}/${arquivo}`, ...restante })),
  }
}
