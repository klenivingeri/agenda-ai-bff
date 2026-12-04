export interface Ambiente {
  /** String de conexão do PostgreSQL: o banco da aplicação. */
  databaseUrl: string
  sessionSecret: string
  /** 32 bytes em hex que cifram o telefone do cliente. Opcional para o resto da API subir sem ela; agendar exige. */
  dataEncryptionKey?: string
  /** ID do cliente OAuth do Google. Opcional: sem ele o login do cliente responde 503 e o resto segue. */
  googleClientId?: string
  /** Chave pública VAPID usada quando a barbearia não tem a sua. Opcional: sem ela o aviso de notificações não aparece. */
  vapidPublicKey?: string
  /** Chave privada VAPID usada quando a barbearia não tem o seu par no banco. Segredo: nunca vai ao front. */
  vapidPrivateKey?: string
  /** Contato do padrão VAPID (`mailto:...`). Sem ele nenhum push é enviado. */
  vapidSubject?: string
  /** Access token do Mercado Pago (`TEST-...` ou `APP_USR-...`), em `COOKIE_SECRET_MERCADOPAGO` (nome herdado). Opcional: sem ele vincular a assinatura e o webhook respondem 503. Segredo. */
  mercadoPagoToken?: string
  /** Origem pública (`https://casa.com.br`) usada no retorno do checkout em vez do host da requisição. O Mercado Pago recusa `localhost` e `http`: só serve no desenvolvimento, com um túnel https. */
  mercadoPagoBackUrlBase?: string
  /** E-mail do comprador de teste do Mercado Pago. Só para testar com credenciais de teste, que recusam pagador real; em produção fica vazio e vale o e-mail do admin. */
  mercadoPagoEmailPagador?: string
  /** `EXIGIR_ACEITE_DOS_TERMOS=true`: o admin precisa aceitar os Termos de uso no painel (shared/termos.ts). Padrão: desligado. */
  exigirAceiteDosTermos?: boolean
}

type VariaveisDeAmbiente = Record<string, string | undefined>

const TAMANHO_MINIMO_SEGREDO = 32

function exigir(variaveis: VariaveisDeAmbiente, nome: string, formato: string): string {
  const valor = variaveis[nome]?.trim()
  if (valor) return valor
  throw new Error(`Variável de ambiente ${nome} ausente (recebido: ${JSON.stringify(variaveis[nome])}). Esperado: ${formato}.`)
}

function exigirSegredo(variaveis: VariaveisDeAmbiente, nome: string): string {
  const valor = exigir(variaveis, nome, `texto com ao menos ${TAMANHO_MINIMO_SEGREDO} caracteres`)
  if (valor.length >= TAMANHO_MINIMO_SEGREDO) return valor
  throw new Error(`Variável de ambiente ${nome} curta demais (${valor.length} caracteres). Esperado: ao menos ${TAMANHO_MINIMO_SEGREDO}.`)
}

const FORMATO_CHAVE_DE_DADOS = /^[0-9a-f]{64}$/i

/** Chave de cifra: ausente é aceito (só agendar a exige); presente tem de ser 32 bytes em hex. */
function lerChaveDeDados(variaveis: VariaveisDeAmbiente): string | undefined {
  const valor = variaveis.DATA_ENCRYPTION_KEY?.trim()
  if (!valor) return undefined
  if (FORMATO_CHAVE_DE_DADOS.test(valor)) return valor
  throw new Error(`Variável de ambiente DATA_ENCRYPTION_KEY inválida (${valor.length} caracteres). Esperado: 64 caracteres hexadecimais (32 bytes).`)
}

/**
 * Lê e valida as variáveis do BFF. Recebe o ambiente por parâmetro para os testes não tocarem em `process.env`.
 * Exemplo: `const ambiente = lerAmbiente(process.env)`.
 */
export function lerAmbiente(variaveis: VariaveisDeAmbiente): Ambiente {
  return {
    databaseUrl: exigir(variaveis, 'DATABASE_URL', 'string de conexão do PostgreSQL (postgres://usuario:senha@host:5432/banco)'),
    sessionSecret: exigirSegredo(variaveis, 'SESSION_SECRET'),
    dataEncryptionKey: lerChaveDeDados(variaveis),
    googleClientId: variaveis.GOOGLE_CLIENT_ID?.trim() || undefined,
    vapidPublicKey: variaveis.VAPID_PUBLIC_KEY?.trim() || undefined,
    vapidPrivateKey: variaveis.VAPID_PRIVATE_KEY?.trim() || undefined,
    vapidSubject: variaveis.VAPID_SUBJECT?.trim() || undefined,
    mercadoPagoToken: variaveis.COOKIE_SECRET_MERCADOPAGO?.trim() || undefined,
    mercadoPagoBackUrlBase: variaveis.MERCADOPAGO_BACK_URL_BASE?.trim().replace(/\/+$/, '') || undefined,
    mercadoPagoEmailPagador: variaveis.MERCADOPAGO_EMAIL_PAGADOR?.trim() || undefined,
    exigirAceiteDosTermos: ['true', '1'].includes(variaveis.EXIGIR_ACEITE_DOS_TERMOS?.trim().toLowerCase() ?? ''),
  }
}
