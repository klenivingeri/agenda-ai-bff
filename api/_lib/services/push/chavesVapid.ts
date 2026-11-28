import { generateKeyPairSync } from 'node:crypto'

export interface ChavesVapid {
  publica: string
  privada: string
}

/**
 * Par de chaves VAPID (P-256) no formato base64url que o Web Push espera. É o mesmo formato do
 * `web-push generate-vapid-keys`, mas sem depender do pacote. Gere um par por barbearia (guardado no registro da barbearia).
 * Exemplo: `const { publica, privada } = gerarChavesVapid()`.
 */
export function gerarChavesVapid(): ChavesVapid {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x = '', y = '' } = publicKey.export({ format: 'jwk' })
  const pontoNaoComprimido = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')])
  return { publica: pontoNaoComprimido.toString('base64url'), privada: privateKey.export({ format: 'jwk' }).d ?? '' }
}
