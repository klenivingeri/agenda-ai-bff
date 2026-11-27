import { criarAplicacaoPadrao } from './_lib/aplicacao.ts'

// Rota única do BFF (GUIDELINES.md, 2): fina, só entrega a requisição à aplicação. A lógica está em ./_lib.
// Criada fora do handler para a conexão com o Mongo ser reaproveitada entre invocações.
const aplicacao = criarAplicacaoPadrao()

export default { fetch: (requisicao: Request): Promise<Response> => aplicacao(requisicao) }
