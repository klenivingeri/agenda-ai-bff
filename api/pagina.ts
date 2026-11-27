import { criarAplicacaoPadrao } from './_lib/aplicacao.ts'

// Entrada de `/` (vercel.json): devolve o HTML do app com nome e imagem da barbearia para a prévia de links. Fina, como o BFF.
const aplicacao = criarAplicacaoPadrao()

export default {
  fetch: (requisicao: Request): Promise<Response> => {
    const destino = new URL('/api/site/pagina', requisicao.url)
    return aplicacao(new Request(destino, { headers: requisicao.headers }))
  },
}
