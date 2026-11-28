export interface Ambiente {
  /** String de conexão do PostgreSQL. Quando presente, é o banco da aplicação; sem ela vale o Mongo (transição da migração). */
  databaseUrl?: string
  mongodbUri?: string
  mongodbDb?: string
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

/** Banco da aplicação: `DATABASE_URL` (Postgres) tem prioridade; sem ela o Mongo continua exigindo as duas variáveis dele. */
function lerBanco(variaveis: VariaveisDeAmbiente): Pick<Ambiente, 'databaseUrl' | 'mongodbUri' | 'mongodbDb'> {
  const databaseUrl = variaveis.DATABASE_URL?.trim()
  // Com as duas configuradas o Mongo segue lido: a migração (`npm run db:migrar`) precisa da origem e do destino ao mesmo tempo.
  if (databaseUrl) return { databaseUrl, mongodbUri: variaveis.MONGODB_URI?.trim() || undefined, mongodbDb: variaveis.MONGODB_DB?.trim() || undefined }
  return {
    mongodbUri: exigir(variaveis, 'MONGODB_URI', 'string de conexão do Mongo (mongodb+srv://...), ou DATABASE_URL do PostgreSQL'),
    mongodbDb: exigir(variaveis, 'MONGODB_DB', 'nome do database da aplicação'),
  }
}

export type BancoDoAmbiente = { tipo: 'postgres'; url: string } | { tipo: 'mongo'; uri: string; db: string }

/** Qual banco usar, já com as variáveis do tipo certo. Falha se nenhum estiver configurado (só acontece com um `Ambiente` montado à mão). */
export function bancoDoAmbiente(ambiente: Pick<Ambiente, 'databaseUrl' | 'mongodbUri' | 'mongodbDb'>): BancoDoAmbiente {
  if (ambiente.databaseUrl) return { tipo: 'postgres', url: ambiente.databaseUrl }
  if (ambiente.mongodbUri && ambiente.mongodbDb) return { tipo: 'mongo', uri: ambiente.mongodbUri, db: ambiente.mongodbDb }
  // Só diz o que falta: o ambiente carrega segredos (URL com senha), que não podem ir parar num log.
  const ausentes = [ambiente.databaseUrl ? '' : 'databaseUrl', ambiente.mongodbUri ? '' : 'mongodbUri', ambiente.mongodbDb ? '' : 'mongodbDb'].filter(Boolean)
  throw new Error(`Nenhum banco configurado (ausentes: ${ausentes.join(', ')}). Esperado: databaseUrl (PostgreSQL) ou mongodbUri e mongodbDb (Mongo).`)
}

/**
 * Lê e valida as variáveis do BFF. Recebe o ambiente por parâmetro para os testes não tocarem em `process.env`.
 * Exemplo: `const ambiente = lerAmbiente(process.env)`.
 */
export function lerAmbiente(variaveis: VariaveisDeAmbiente): Ambiente {
  return {
    ...lerBanco(variaveis),
    sessionSecret: exigirSegredo(variaveis, 'SESSION_SECRET'),
    dataEncryptionKey: lerChaveDeDados(variaveis),
    googleClientId: variaveis.GOOGLE_CLIENT_ID?.trim() || undefined,
    vapidPublicKey: variaveis.VAPID_PUBLIC_KEY?.trim() || undefined,
    vapidPrivateKey: variaveis.VAPID_PRIVATE_KEY?.trim() || undefined,
    vapidSubject: variaveis.VAPID_SUBJECT?.trim() || undefined,
  }
}
