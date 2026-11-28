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

/**
 * Manifest do app do painel (a equipe). É outro app: tem identificador, nome e endereço inicial próprios (`/painel`), com os mesmos
 * ícones da barbearia. Assim quem instala o painel abre sempre nele, e quem instala o site do cliente abre sempre na página inicial.
 */
export function montarManifestDoPainel(nome: string | null): Record<string, unknown> {
  const nomeDoApp = `${nome?.trim() || NOME_PADRAO_DO_APP} Painel`
  return { ...montarManifest(nome), id: '/painel', name: nomeDoApp, short_name: nomeDoApp, description: 'Agenda e gestão do negócio.', start_url: '/painel', scope: '/painel' }
}
