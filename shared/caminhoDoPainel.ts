/** `true` para `/painel` e tudo abaixo dele: é o que separa o app do painel (equipe) do site do cliente. Serve ao servidor e ao front. */
export const ehCaminhoDoPainel = (caminho: string): boolean => caminho === '/painel' || caminho.startsWith('/painel/')
