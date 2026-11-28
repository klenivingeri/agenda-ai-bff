import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { NOME_PADRAO_DO_APP } from './manifest.ts'

/** O build renomeia `dist/index.html` para este nome (vite.config.ts) para que `/` caia na função e não no arquivo estático. */
export const ARQUIVO_HTML_DO_APP = 'app.html'

const escapar = (texto: string): string =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Descrição da página do Eniv (a empresa) ao compartilhar o link. */
export const DESCRICAO_DO_ENIV = 'Agenda online para o seu negócio: seus clientes marcam o horário sozinhos e você controla tudo num painel simples e seguro.'

export const descricaoDoCompartilhamento = (nome: string | null): string =>
  nome ? `Agende o seu horário na ${nome}: escolha os serviços e reserve em poucos toques.` : 'Escolha os serviços e agende o seu horário na barbearia.'

/** Etiquetas Open Graph: WhatsApp, Telegram e afins leem o HTML cru (sem rodar JS), então o nome e a imagem têm de estar aqui. */
function etiquetasDeCompartilhamento(nome: string, descricao: string, origem: string): string {
  const imagem = `${origem}/api/site/marca/icon-512.png`
  return [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapar(nome)}" />`,
    `<meta property="og:title" content="${escapar(nome)}" />`,
    `<meta property="og:description" content="${escapar(descricao)}" />`,
    `<meta property="og:url" content="${escapar(origem)}/" />`,
    `<meta property="og:image" content="${escapar(imagem)}" />`,
    `<meta property="og:image:width" content="512" />`,
    `<meta property="og:image:height" content="512" />`,
    `<meta name="twitter:card" content="summary" />`,
  ].join('\n    ')
}

/**
 * Coloca nome, descrição e imagem da barbearia no HTML do app. Exemplo: `injetarMarcaNoHtml(html, 'Barber House', 'https://x.com')`.
 * `nome` nulo (host sem barbearia) mantém o nome neutro.
 */
export function injetarMarcaNoHtml(html: string, nome: string | null, origem: string, descricaoPropria?: string): string {
  const nomeDoApp = nome?.trim() || NOME_PADRAO_DO_APP
  const descricao = descricaoPropria ?? descricaoDoCompartilhamento(nome)
  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escapar(nomeDoApp)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, (_, abre: string, fecha: string) => `${abre}${escapar(descricao)}${fecha}`)
    .replace('</head>', () => `    ${etiquetasDeCompartilhamento(nomeDoApp, descricao, origem)}\n  </head>`)
}

const MANIFEST_DO_SITE = '/api/site/manifest.webmanifest'
const MANIFEST_DO_PAINEL = '/api/site/manifest-painel.webmanifest'

/**
 * Para as páginas `/painel`: aponta o HTML para o manifest do painel e põe "Painel" no título (o nome do ícone no iOS). Tem de ser
 * no HTML, e não só no navegador, para o navegador já ver o manifest certo quando a pessoa instala.
 */
export function paraPaginaDoPainel(html: string, nome: string | null): string {
  const titulo = `${nome?.trim() || NOME_PADRAO_DO_APP} Painel`
  return html.replace(MANIFEST_DO_SITE, MANIFEST_DO_PAINEL).replace(/<title>[^<]*<\/title>/, () => `<title>${escapar(titulo)}</title>`)
}

/** O HTML do build fica em `dist/`, sob o diretório de trabalho do servidor. */
export async function lerHtmlDoApp(raiz = join(process.cwd(), 'dist')): Promise<string | null> {
  return readFile(join(raiz, ARQUIVO_HTML_DO_APP), 'utf8').catch(() => null)
}
